import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { lessonSchema } from "@/lib/validators";

// GET /api/courses/[id]/lessons/[lessonId]
export async function GET(
  req: Request,
  { params }: { params: { id: string; lessonId: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
  }

  try {
    const lesson = await prisma.lesson.findUnique({
      where: { id: params.lessonId },
      include: {
        course: {
          select: {
            id: true,
            title: true,
            teacherId: true,
            published: true,
            lessons: {
              select: { id: true, title: true, order: true },
              orderBy: { order: "asc" },
            },
          },
        },
      },
    });

    if (!lesson || lesson.courseId !== params.id) {
      return NextResponse.json({ error: "Konu bulunamadı." }, { status: 404 });
    }

    // Öğrenci kontrolü: Yayınlanmamış dersin konusunu göremez
    if (session.user.role === "STUDENT" && !lesson.course.published) {
      return NextResponse.json({ error: "Erişim yetkiniz yok." }, { status: 403 });
    }

    const isOwnerOrAdmin =
      lesson.course.teacherId === session.user.id || session.user.role === "ADMIN";

    return NextResponse.json({
      ...lesson,
      isOwnerOrAdmin,
    });
  } catch (error) {
    console.error("Konu getirme hatası:", error);
    return NextResponse.json(
      { error: "Konu yüklenirken bir hata oluştu." },
      { status: 500 }
    );
  }
}

// PUT /api/courses/[id]/lessons/[lessonId]
export async function PUT(
  req: Request,
  { params }: { params: { id: string; lessonId: string } }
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

    if (course.teacherId !== session.user.id && session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Yetkiniz yok." }, { status: 403 });
    }

    const body = await req.json();
    const result = lessonSchema.safeParse(body);

    if (!result.success) {
      const errorMessage = result.error.errors[0]?.message || "Geçersiz veriler";
      return NextResponse.json({ error: errorMessage }, { status: 400 });
    }

    const { title, content, order } = result.data;

    const updated = await prisma.lesson.update({
      where: { id: params.lessonId },
      data: {
        title,
        content: content || null,
        order: order ?? 0,
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Konu güncelleme hatası:", error);
    return NextResponse.json(
      { error: "Konu güncellenirken bir hata oluştu." },
      { status: 500 }
    );
  }
}

// DELETE /api/courses/[id]/lessons/[lessonId]
export async function DELETE(
  req: Request,
  { params }: { params: { id: string; lessonId: string } }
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

    if (course.teacherId !== session.user.id && session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Yetkiniz yok." }, { status: 403 });
    }

    await prisma.lesson.delete({
      where: { id: params.lessonId },
    });

    return NextResponse.json({ message: "Konu başarıyla silindi." });
  } catch (error) {
    console.error("Konu silme hatası:", error);
    return NextResponse.json(
      { error: "Konu silinirken bir hata oluştu." },
      { status: 500 }
    );
  }
}

