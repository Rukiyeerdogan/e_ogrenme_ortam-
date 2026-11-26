import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { assignmentSchema } from "@/lib/validators";

// GET /api/assignments
// Listeleme: Ödevler son teslim tarihine göre sıralı listelenir ve durumları (Açık / Süresi Geçti) belirtilir.
// Yetkilendirme: Ödevleri yalnızca o derse kayıtlı öğrenciler ve dersin öğretmeni görüntüleyebilir.
export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
  }

  const role = session.user.role;
  const userId = session.user.id;
  const { searchParams } = new URL(req.url);
  const courseIdParam = searchParams.get("courseId");

  try {
    let whereCondition: any = {};

    if (role === "STUDENT") {
      // Öğrenci YALNIZCA onaylı kayıtlı olduğu derslerin ödevlerini görebilir
      whereCondition = {
        course: {
          enrollments: {
            some: { userId, status: "APPROVED" },
          },
        },
      };
    } else if (role === "TEACHER") {
      // Öğretmen kendi derslerinin ödevlerini görebilir
      whereCondition = {
        course: {
          teacherId: userId,
        },
      };
    }

    if (courseIdParam) {
      whereCondition.courseId = courseIdParam;
    }

    const assignments = await prisma.assignment.findMany({
      where: whereCondition,
      include: {
        course: {
          select: { id: true, title: true, teacherId: true },
        },
        submissions: {
          where: role === "STUDENT" ? { studentId: userId } : undefined,
          select: {
            id: true,
            grade: true,
            feedback: true,
            submittedAt: true,
            gradedAt: true,
            studentId: true,
          },
        },
        _count: {
          select: { submissions: true },
        },
      },
      // Son teslim tarihine göre sıralı listelenir
      orderBy: { dueDate: "asc" },
    });

    const now = new Date();

    const formatted = assignments.map((a) => {
      const isOverdue = a.dueDate ? new Date(a.dueDate) < now : false;
      const statusLabel = isOverdue ? "Süresi Geçti" : "Açık";
      const mySubmission = a.submissions?.[0] || null;

      return {
        id: a.id,
        title: a.title,
        description: a.description,
        dueDate: a.dueDate,
        maxGrade: a.maxGrade,
        courseId: a.courseId,
        course: a.course,
        createdAt: a.createdAt,
        isOverdue,
        statusLabel, // "Açık" | "Süresi Geçti"
        submissionCount: a._count.submissions,
        mySubmission: mySubmission
          ? {
              id: mySubmission.id,
              grade: mySubmission.grade,
              hasGrade: mySubmission.grade !== null,
              submittedAt: mySubmission.submittedAt,
            }
          : null,
      };
    });

    return NextResponse.json(formatted);
  } catch (error) {
    console.error("Ödevler listelenirken hata:", error);
    return NextResponse.json(
      { error: "Ödevler yüklenirken hata oluştu." },
      { status: 500 }
    );
  }
}

// POST /api/assignments
// CRUD: Dersin öğretmeni derse bağlı ödev ekleyebilir (başlık, zengin metin editörlü açıklama, son teslim tarihi, maksimum puan).
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const result = assignmentSchema.safeParse(body);

    if (!result.success) {
      const errorMessage = result.error.errors[0]?.message || "Geçersiz veriler";
      return NextResponse.json({ error: errorMessage }, { status: 400 });
    }

    const { title, description, dueDate, maxGrade, courseId } = result.data;

    // Yetkilendirme: Ekleme yalnızca dersin öğretmenine (veya admine) açıktır!
    const course = await prisma.course.findUnique({
      where: { id: courseId },
    });

    if (!course) {
      return NextResponse.json({ error: "Ders bulunamadı." }, { status: 404 });
    }

    if (course.teacherId !== session.user.id && session.user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Bu derse ödev ekleme yetkiniz yok. Yalnızca dersin öğretmeni ödev ekleyebilir." },
        { status: 403 }
      );
    }

    const assignment = await prisma.assignment.create({
      data: {
        title,
        description: description || null,
        dueDate: dueDate ? new Date(dueDate) : null,
        maxGrade: maxGrade ?? 100,
        courseId,
      },
      include: {
        course: { select: { id: true, title: true } },
      },
    });

    return NextResponse.json(assignment, { status: 201 });
  } catch (error) {
    console.error("Ödev oluşturma hatası:", error);
    return NextResponse.json(
      { error: "Ödev kaydedilirken bir hata oluştu." },
      { status: 500 }
    );
  }
}
