import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { lessonSchema } from "@/lib/validators";

// GET /api/courses/[id]/lessons
export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
  }

  try {
    const lessons = await prisma.lesson.findMany({
      where: { courseId: params.id },
      orderBy: { order: "asc" },
    });

    return NextResponse.json(lessons);
  } catch (error) {
    console.error("Ders konuları getirme hatası:", error);
    return NextResponse.json(
      { error: "Konular yüklenirken hata oluştu." },
      { status: 500 }
    );
  }
}

// POST /api/courses/[id]/lessons
export async function POST(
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

    // Yetki: Eğitmen (dersin sahibi) veya Admin
    if (course.teacherId !== session.user.id && session.user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Bu derse konu ekleme yetkiniz yok." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const result = lessonSchema.safeParse(body);

    if (!result.success) {
      const errorMessage = result.error.errors[0]?.message || "Geçersiz veriler";
      return NextResponse.json({ error: errorMessage }, { status: 400 });
    }

    const { title, content, order } = result.data;

    const lesson = await prisma.lesson.create({
      data: {
        title,
        content: content || null,
        order: order ?? 0,
        courseId: params.id,
      },
    });

    return NextResponse.json(lesson, { status: 201 });
  } catch (error) {
    console.error("Konu oluşturma hatası:", error);
    return NextResponse.json(
      { error: "Konu eklenirken bir hata oluştu." },
      { status: 500 }
    );
  }
}

