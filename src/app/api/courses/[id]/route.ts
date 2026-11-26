import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { courseSchema } from "@/lib/validators";

// GET /api/courses/[id]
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
    const course = await prisma.course.findUnique({
      where: { id: params.id },
      include: {
        teacher: {
          select: { id: true, name: true, email: true, about: true },
        },
        enrollments: {
          include: {
            user: {
              select: { id: true, name: true, email: true },
            },
          },
        },
        lessons: {
          orderBy: { order: "asc" },
        },
        assignments: {
          orderBy: { createdAt: "desc" },
          include: {
            submissions: {
              where: { studentId: userId },
              select: { id: true, grade: true, submittedAt: true },
            },
          },
        },
        announcements: {
          orderBy: { createdAt: "desc" },
          include: {
            author: { select: { id: true, name: true } },
          },
        },
        _count: {
          select: {
            lessons: true,
            assignments: true,
            enrollments: {
              where: { status: "APPROVED" },
            },
          },
        },
      },
    });

    if (!course) {
      return NextResponse.json({ error: "Ders bulunamadı." }, { status: 404 });
    }

    const isOwner = course.teacherId === userId;
    const isAdmin = role === "ADMIN";
    const isTeacherOrAdmin = isOwner || isAdmin;

    // Kullanıcının kayıt durumu
    const myEnrollment = course.enrollments.find((e) => e.userId === userId);
    const myEnrollmentStatus = myEnrollment ? myEnrollment.status : null; // "APPROVED" | "PENDING" | "REJECTED" | null
    const isEnrolledAndApproved = myEnrollmentStatus === "APPROVED";

    // Yetkilendirme Kuralı:
    // Ders içeriğine (content, lessons, assignments) YALNIZCA dersin öğretmeni ve kayıtlı (APPROVED) öğrenciler erişebilir!
    const canAccessContent = isTeacherOrAdmin || isEnrolledAndApproved;

    // Güvenlik: Kayıtlı olmayan kullanıcıya ders içeriği sunucuda gizlenir
    const responseData = {
      id: course.id,
      title: course.title,
      shortDescription: course.shortDescription || course.description || "",
      teacher: course.teacher,
      teacherId: course.teacherId,
      published: course.published,
      createdAt: course.createdAt,
      myEnrollmentStatus,
      isOwner,
      isTeacherOrAdmin,
      canAccessContent,
      _count: course._count,
      // Yalnızca yetkililere açık alanlar:
      content: canAccessContent ? course.content : null,
      lessons: canAccessContent ? course.lessons : [],
      assignments: canAccessContent ? course.assignments : [],
      announcements: canAccessContent ? course.announcements : [],
      // Öğretmen için öğrenci kayıt istekleri listesi:
      enrollments: isTeacherOrAdmin ? course.enrollments : [],
    };

    return NextResponse.json(responseData);
  } catch (error) {
    console.error("Ders detayı getirme hatası:", error);
    return NextResponse.json(
      { error: "Ders bilgileri alınırken bir hata oluştu." },
      { status: 500 }
    );
  }
}

// PUT /api/courses/[id] - Yalnızca dersi oluşturan öğretmen dersi düzenleyebilir
export async function PUT(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
  }

  try {
    const course = await prisma.course.findUnique({
      where: { id: params.id },
    });

    if (!course) {
      return NextResponse.json({ error: "Ders bulunamadı." }, { status: 404 });
    }

    // Yetkilendirme: Yalnızca dersi oluşturan öğretmen (veya admin) düzenleyebilir
    if (course.teacherId !== session.user.id && session.user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Bu dersi yalnızca oluşturan öğretmen düzenleyebilir." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const result = courseSchema.safeParse(body);

    if (!result.success) {
      const errorMessage = result.error.errors[0]?.message || "Geçersiz veriler";
      return NextResponse.json({ error: errorMessage }, { status: 400 });
    }

    const { title, shortDescription, content, published } = result.data;

    const updated = await prisma.course.update({
      where: { id: params.id },
      data: {
        title,
        shortDescription: shortDescription || null,
        content: content || null,
        description: shortDescription || null,
        published: published ?? course.published,
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Ders güncelleme hatası:", error);
    return NextResponse.json(
      { error: "Ders güncellenirken bir hata oluştu." },
      { status: 500 }
    );
  }
}

// DELETE /api/courses/[id] - Yalnızca dersi oluşturan öğretmen dersi silebilir
export async function DELETE(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
  }

  try {
    const course = await prisma.course.findUnique({
      where: { id: params.id },
    });

    if (!course) {
      return NextResponse.json({ error: "Ders bulunamadı." }, { status: 404 });
    }

    // Yetkilendirme: Yalnızca dersi oluşturan öğretmen (veya admin) silebilir
    if (course.teacherId !== session.user.id && session.user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Bu dersi yalnızca oluşturan öğretmen silebilir." },
        { status: 403 }
      );
    }

    // Cascade delete: Ders silindiğinde bağlı tüm kayıtlar silinir
    await prisma.course.delete({
      where: { id: params.id },
    });

    return NextResponse.json({ message: "Ders ve bağlı tüm kayıtlar silindi." });
  } catch (error) {
    console.error("Ders silme hatası:", error);
    return NextResponse.json(
      { error: "Ders silinirken bir hata oluştu." },
      { status: 500 }
    );
  }
}
