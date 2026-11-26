import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

// GET /api/submissions/[id]
// Yetkilendirme: Öğrenci sadece kendi teslimini görür. Öğretmen kendi dersinin teslimlerini görür.
export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
  }

  const userId = session.user.id;
  const role = session.user.role;

  try {
    const submission = await prisma.submission.findUnique({
      where: { id: params.id },
      include: {
        student: { select: { id: true, name: true, email: true } },
        assignment: {
          include: {
            course: { select: { id: true, title: true, teacherId: true } },
          },
        },
      },
    });

    if (!submission) {
      return NextResponse.json({ error: "Teslim kaydı bulunamadı." }, { status: 404 });
    }

    const isOwner = submission.studentId === userId;
    const isTeacher = submission.assignment.course.teacherId === userId;
    const isAdmin = role === "ADMIN";

    // Yetki kontrolü: Öğrenci başka öğrencilerin teslimlerine erişemez!
    if (!isOwner && !isTeacher && !isAdmin) {
      return NextResponse.json(
        { error: "Bu teslimi görüntüleme yetkiniz yok." },
        { status: 403 }
      );
    }

    return NextResponse.json(submission);
  } catch (error) {
    console.error("Teslim getirme hatası:", error);
    return NextResponse.json(
      { error: "Teslim bilgisi alınırken hata oluştu." },
      { status: 500 }
    );
  }
}

// PUT /api/submissions/[id]
// İki durum:
// 1. Öğrenci: Henüz not verilmemişse ve süre geçmemişse teslimini düzenler.
// 2. Öğretmen: Ödevin maksimum puanını (maxGrade) geçmeyecek şekilde puan verir ve editörle geri bildirim yazar.
export async function PUT(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
  }

  const userId = session.user.id;
  const role = session.user.role;

  try {
    const submission = await prisma.submission.findUnique({
      where: { id: params.id },
      include: {
        assignment: {
          include: {
            course: true,
          },
        },
      },
    });

    if (!submission) {
      return NextResponse.json({ error: "Teslim kaydı bulunamadı." }, { status: 404 });
    }

    const isStudentOwner = submission.studentId === userId;
    const isCourseTeacher = submission.assignment.course.teacherId === userId;
    const isAdmin = role === "ADMIN";

    const body = await req.json();

    // 1. DURUM: Öğrenci teslimini düzenliyor
    if (isStudentOwner && role === "STUDENT") {
      const now = new Date();
      // Sunucu doğrulaması: Son teslim tarihi geçti mi?
      if (
        submission.assignment.dueDate &&
        now > new Date(submission.assignment.dueDate)
      ) {
        return NextResponse.json(
          { error: "Son teslim tarihi geçtiği için teslim düzenlenemez!" },
          { status: 400 }
        );
      }

      // Sunucu doğrulaması: Not verilmiş mi?
      if (submission.grade !== null) {
        return NextResponse.json(
          { error: "Ödevinize not verildiği için tesliminizi düzenleyemezsiniz." },
          { status: 400 }
        );
      }

      const { content } = body;
      if (!content || !content.trim() || content === "<p></p>") {
        return NextResponse.json({ error: "İçerik boş bırakılamaz." }, { status: 400 });
      }

      const updated = await prisma.submission.update({
        where: { id: params.id },
        data: {
          content,
          submittedAt: new Date(),
        },
      });

      return NextResponse.json({
        message: "Tesliminiz başarıyla güncellendi.",
        submission: updated,
      });
    }

    // 2. DURUM: Öğretmen notlandırıyor ve geri bildirim veriyor
    if (isCourseTeacher || isAdmin) {
      const { grade, feedback } = body;

      const maxGrade = submission.assignment.maxGrade || 100;
      const parsedGrade =
        grade !== undefined && grade !== "" ? parseInt(String(grade), 10) : null;

      // Validasyon: Ödevin maksimum puanını geçmeyecek şekilde puan verilir
      if (parsedGrade !== null) {
        if (isNaN(parsedGrade) || parsedGrade < 0 || parsedGrade > maxGrade) {
          return NextResponse.json(
            { error: `Verilen not 0 ile maksimum puan (${maxGrade}) arasında bir sayı olmalıdır.` },
            { status: 400 }
          );
        }
      }

      const updated = await prisma.submission.update({
        where: { id: params.id },
        data: {
          grade: parsedGrade,
          feedback: feedback || null,
          gradedAt: new Date(),
        },
      });

      return NextResponse.json({
        message: "Ödev başarıyla notlandırıldı ve geri bildirim kaydedildi.",
        submission: updated,
      });
    }

    return NextResponse.json({ error: "Yetkisiz işlem." }, { status: 403 });
  } catch (error) {
    console.error("Teslim işlem hatası:", error);
    return NextResponse.json(
      { error: "İşlem sırasında bir hata oluştu." },
      { status: 500 }
    );
  }
}

// DELETE /api/submissions/[id]
// Düzenleme/Geri Çekme: Öğrenci, son teslim tarihine kadar ve henüz not verilmemişse teslimini geri çekebilir.
export async function DELETE(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
  }

  const userId = session.user.id;

  try {
    const submission = await prisma.submission.findUnique({
      where: { id: params.id },
      include: {
        assignment: true,
      },
    });

    if (!submission) {
      return NextResponse.json({ error: "Teslim kaydı bulunamadı." }, { status: 404 });
    }

    // Yalnızca öğrenci kendi teslimini geri çekebilir (veya admin)
    if (submission.studentId !== userId && session.user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Bu teslimi geri çekme yetkiniz yok." },
        { status: 403 }
      );
    }

    const now = new Date();
    // Sunucu Kontrolü 1: Son teslim tarihi geçti mi?
    if (
      submission.assignment.dueDate &&
      now > new Date(submission.assignment.dueDate)
    ) {
      return NextResponse.json(
        { error: "Son teslim tarihi geçtiği için teslim geri çekilemez!" },
        { status: 400 }
      );
    }

    // Sunucu Kontrolü 2: Not verilmiş mi?
    if (submission.grade !== null) {
      return NextResponse.json(
        { error: "Öğretmeniniz ödevinize not verdiği için teslimi geri çekemezsiniz!" },
        { status: 400 }
      );
    }

    await prisma.submission.delete({
      where: { id: params.id },
    });

    return NextResponse.json({ message: "Tesliminiz başarıyla geri çekildi." });
  } catch (error) {
    console.error("Teslim geri çekme hatası:", error);
    return NextResponse.json(
      { error: "Teslim geri çekilirken hata oluştu." },
      { status: 500 }
    );
  }
}
