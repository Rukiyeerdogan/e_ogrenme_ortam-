import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

// GET /api/assignments/[id]
// Yetkilendirme: Ödevleri yalnızca o derse kayıtlı öğrenciler ve dersin öğretmeni görüntüleyebilir.
// Öğrenci sadece kendi teslimini ve notunu görür. Öğretmen ise tüm teslimleri ve teslim etmeyen öğrencilerin listesini görür.
export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
  }

  const role = session.user.role;
  const userId = session.user.id;

  try {
    const assignment = await prisma.assignment.findUnique({
      where: { id: params.id },
      include: {
        course: {
          select: {
            id: true,
            title: true,
            teacherId: true,
            teacher: { select: { id: true, name: true } },
            enrollments: {
              where: { status: "APPROVED" },
              select: {
                userId: true,
                user: { select: { id: true, name: true, email: true } },
              },
            },
          },
        },
        submissions: {
          include: {
            student: {
              select: { id: true, name: true, email: true },
            },
          },
          orderBy: { submittedAt: "desc" },
        },
      },
    });

    if (!assignment) {
      return NextResponse.json({ error: "Ödev bulunamadı." }, { status: 404 });
    }

    const isTeacher = assignment.course.teacherId === userId;
    const isAdmin = role === "ADMIN";
    const isTeacherOrAdmin = isTeacher || isAdmin;

    // Yetkilendirme kontrolü: Öğrenci derse kayıtlı mı?
    const isEnrolled = assignment.course.enrollments.some(
      (e) => e.userId === userId
    );

    if (!isTeacherOrAdmin && !isEnrolled) {
      return NextResponse.json(
        { error: "Bu ödevi görüntüleme yetkiniz yok. Yalnızca derse kayıtlı öğrenciler erişebilir." },
        { status: 403 }
      );
    }

    const now = new Date();
    const isOverdue = assignment.dueDate ? new Date(assignment.dueDate) < now : false;

    // Öğrenci ise: SADECE kendi teslimini görür
    if (!isTeacherOrAdmin) {
      const mySubmission = assignment.submissions.find(
        (s) => s.studentId === userId
      );

      // Öğrenci son teslim tarihine kadar ve henüz not verilmemişse teslimini düzenleyebilir veya geri çekebilir
      const canEditOrWithdraw =
        Boolean(mySubmission) &&
        !isOverdue &&
        mySubmission?.grade === null;

      return NextResponse.json({
        id: assignment.id,
        title: assignment.title,
        description: assignment.description,
        dueDate: assignment.dueDate,
        maxGrade: assignment.maxGrade,
        courseId: assignment.courseId,
        course: {
          id: assignment.course.id,
          title: assignment.course.title,
          teacher: assignment.course.teacher,
        },
        createdAt: assignment.createdAt,
        isOverdue,
        statusLabel: isOverdue ? "Süresi Geçti" : "Açık",
        isTeacherOrAdmin: false,
        mySubmission: mySubmission || null,
        canEditOrWithdraw,
      });
    }

    // Öğretmen/Admin ise: Tüm teslimleri VE teslim etmeyen öğrencilerin listesini görür
    const submittedStudentIds = new Set(
      assignment.submissions.map((s) => s.studentId)
    );

    // Derse kayıtlı olup henüz teslim yapmamış öğrenciler
    const unsubmittedStudents = assignment.course.enrollments
      .filter((e) => !submittedStudentIds.has(e.userId))
      .map((e) => e.user);

    return NextResponse.json({
      id: assignment.id,
      title: assignment.title,
      description: assignment.description,
      dueDate: assignment.dueDate,
      maxGrade: assignment.maxGrade,
      courseId: assignment.courseId,
      course: {
        id: assignment.course.id,
        title: assignment.course.title,
        teacher: assignment.course.teacher,
      },
      createdAt: assignment.createdAt,
      isOverdue,
      statusLabel: isOverdue ? "Süresi Geçti" : "Açık",
      isTeacherOrAdmin: true,
      submissions: assignment.submissions,
      unsubmittedStudents, // Teslim etmeyen öğrenciler listesi
    });
  } catch (error) {
    console.error("Ödev getirme hatası:", error);
    return NextResponse.json(
      { error: "Ödev yüklenirken bir hata oluştu." },
      { status: 500 }
    );
  }
}

// PUT /api/assignments/[id]
// CRUD: Dersin öğretmeni tüm alanları güncelleyebilir (başlık, açıklama, son teslim tarihi, maksimum puan).
export async function PUT(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
  }

  try {
    const assignment = await prisma.assignment.findUnique({
      where: { id: params.id },
      include: { course: true },
    });

    if (!assignment) {
      return NextResponse.json({ error: "Ödev bulunamadı." }, { status: 404 });
    }

    // Yetkilendirme: Düzenleme yalnızca dersin öğretmenine (veya admine) açıktır!
    if (
      assignment.course.teacherId !== session.user.id &&
      session.user.role !== "ADMIN"
    ) {
      return NextResponse.json(
        { error: "Bu ödevi düzenleme yetkiniz yok. Yalnızca dersin öğretmeni düzenleyebilir." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { title, description, dueDate, maxGrade } = body;

    const updated = await prisma.assignment.update({
      where: { id: params.id },
      data: {
        title: title !== undefined ? title.trim() : assignment.title,
        description: description !== undefined ? description : assignment.description,
        dueDate: dueDate !== undefined ? (dueDate ? new Date(dueDate) : null) : assignment.dueDate,
        maxGrade: maxGrade !== undefined ? parseInt(String(maxGrade), 10) : assignment.maxGrade,
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Ödev güncelleme hatası:", error);
    return NextResponse.json(
      { error: "Ödev güncellenirken bir hata oluştu." },
      { status: 500 }
    );
  }
}

// DELETE /api/assignments/[id]
// CRUD: Dersin öğretmeni ödevi silebilir.
export async function DELETE(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
  }

  try {
    const assignment = await prisma.assignment.findUnique({
      where: { id: params.id },
      include: { course: true },
    });

    if (!assignment) {
      return NextResponse.json({ error: "Ödev bulunamadı." }, { status: 404 });
    }

    // Yetkilendirme: Silme yalnızca dersin öğretmenine (veya admine) açıktır!
    if (
      assignment.course.teacherId !== session.user.id &&
      session.user.role !== "ADMIN"
    ) {
      return NextResponse.json(
        { error: "Bu ödevi silme yetkiniz yok. Yalnızca dersin öğretmeni silebilir." },
        { status: 403 }
      );
    }

    // Cascade delete sayesinde tüm teslimler silinir
    await prisma.assignment.delete({
      where: { id: params.id },
    });

    return NextResponse.json({ message: "Ödev başarıyla silindi." });
  } catch (error) {
    console.error("Ödev silme hatası:", error);
    return NextResponse.json(
      { error: "Ödev silinirken bir hata oluştu." },
      { status: 500 }
    );
  }
}
