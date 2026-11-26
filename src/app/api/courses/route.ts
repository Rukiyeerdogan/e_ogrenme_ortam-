import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { courseSchema } from "@/lib/validators";

// GET /api/courses
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
  }

  const role = session.user.role;
  const userId = session.user.id;

  try {
    let whereCondition: any = {};

    if (role === "STUDENT") {
      whereCondition = { published: true };
    } else if (role === "TEACHER") {
      whereCondition = {
        OR: [{ teacherId: userId }, { published: true }],
      };
    }

    const courses = await prisma.course.findMany({
      where: whereCondition,
      include: {
        teacher: {
          select: { id: true, name: true, email: true },
        },
        enrollments: {
          where: { userId },
          select: { id: true, status: true },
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
      orderBy: { createdAt: "desc" },
    });

    // Herkes ders başlığını, kısa açıklamasını ve kendi katılım durumunu görebilir
    const formatted = courses.map((course) => {
      const myEnrollment = course.enrollments[0];
      return {
        id: course.id,
        title: course.title,
        shortDescription: course.shortDescription || course.description || "",
        teacher: course.teacher,
        published: course.published,
        createdAt: course.createdAt,
        enrollmentStatus: myEnrollment ? myEnrollment.status : null, // "APPROVED" | "PENDING" | "REJECTED" | null
        isEnrolled: myEnrollment?.status === "APPROVED",
        isPending: myEnrollment?.status === "PENDING",
        isRejected: myEnrollment?.status === "REJECTED",
        _count: course._count,
      };
    });

    return NextResponse.json(formatted);
  } catch (error) {
    console.error("Dersler listelenirken hata:", error);
    return NextResponse.json(
      { error: "Dersler yüklenirken bir hata oluştu." },
      { status: 500 }
    );
  }
}

// POST /api/courses - Öğretmen başlık, kısa açıklama ve zengin metin editörüyle ders içeriği oluşturabilir
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
  }

  // Yetki denetimi: Yalnızca Öğretmen ve Admin ders oluşturabilir
  if (session.user.role !== "TEACHER" && session.user.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Ders oluşturma yetkiniz bulunmuyor. Yalnızca öğretmenler ders oluşturabilir." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const result = courseSchema.safeParse(body);

    if (!result.success) {
      const errorMessage = result.error.errors[0]?.message || "Geçersiz veriler";
      return NextResponse.json({ error: errorMessage }, { status: 400 });
    }

    const { title, shortDescription, content, description, published } = result.data;

    const course = await prisma.course.create({
      data: {
        title,
        shortDescription: shortDescription || null,
        content: content || null,
        description: shortDescription || description || null,
        published: published ?? true,
        teacherId: session.user.id,
      },
      include: {
        teacher: {
          select: { id: true, name: true },
        },
      },
    });

    return NextResponse.json(course, { status: 201 });
  } catch (error) {
    console.error("Ders oluşturulurken hata:", error);
    return NextResponse.json(
      { error: "Ders kaydedilirken bir hata oluştu." },
      { status: 500 }
    );
  }
}
