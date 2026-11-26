import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { submissionSchema } from "@/lib/validators";

// POST /api/submissions - Öğrenci ödev teslimi (İlk teslim veya güncelleme)
// Validasyon: Son teslim tarihi geçtikten sonra teslim ve düzenleme istekleri sunucu tarafında kesinlikle reddedilir!
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
  }

  if (session.user.role !== "STUDENT") {
    return NextResponse.json(
      { error: "Yalnızca öğrenciler ödev teslim edebilir." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const result = submissionSchema.safeParse(body);

    if (!result.success) {
      const errorMessage = result.error.errors[0]?.message || "Geçersiz veriler";
      return NextResponse.json({ error: errorMessage }, { status: 400 });
    }

    const { content, assignmentId } = result.data;
    const studentId = session.user.id;

    // Ödev ve ders kaydı doğrulaması
    const assignment = await prisma.assignment.findUnique({
      where: { id: assignmentId },
      include: {
        course: {
          include: {
            enrollments: {
              where: { userId: studentId, status: "APPROVED" },
            },
          },
        },
      },
    });

    if (!assignment) {
      return NextResponse.json({ error: "Ödev bulunamadı." }, { status: 404 });
    }

    // Yetkilendirme: Öğrenci derse kayıtlı olmalıdır
    if (assignment.course.enrollments.length === 0) {
      return NextResponse.json(
        { error: "Bu ödevi teslim etmek için derse onaylı kayıtlı olmalısınız." },
        { status: 403 }
      );
    }

    // Sunucu Tarafı Validasyon: Son teslim tarihi geçti mi?
    const now = new Date();
    if (assignment.dueDate && now > new Date(assignment.dueDate)) {
      return NextResponse.json(
        { error: "Bu ödevin son teslim tarihi geçmiştir. Son teslim tarihi geçtikten sonra teslim yapılamaz!" },
        { status: 400 }
      );
    }

    // Daha önce teslim yapılmış mı?
    const existing = await prisma.submission.findUnique({
      where: {
        assignmentId_studentId: {
          assignmentId,
          studentId,
        },
      },
    });

    if (existing) {
      // Eğer not verilmişse düzenleme yapılamaz!
      if (existing.grade !== null) {
        return NextResponse.json(
          { error: "Bu ödeve öğretmeniniz tarafından not verildiği için tesliminizi değiştiremezsiniz." },
          { status: 400 }
        );
      }

      // Henüz not verilmemiş ve süre geçmemiş -> Teslim güncellenir
      const updated = await prisma.submission.update({
        where: { id: existing.id },
        data: {
          content,
          submittedAt: new Date(),
        },
      });

      return NextResponse.json({
        message: "Ödev tesliminiz başarıyla güncellendi! 🎉",
        submission: updated,
      });
    }

    // Yeni teslim oluştur (Ödev başına tek teslim kuralı)
    const submission = await prisma.submission.create({
      data: {
        content,
        assignmentId,
        studentId,
      },
    });

    return NextResponse.json(
      {
        message: "Ödeviniz başarıyla teslim edildi! 🎉",
        submission,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Ödev teslim hatası:", error);
    return NextResponse.json(
      { error: "Ödev teslim edilirken bir sunucu hatası oluştu." },
      { status: 500 }
    );
  }
}
