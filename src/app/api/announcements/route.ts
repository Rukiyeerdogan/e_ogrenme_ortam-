import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { announcementSchema } from "@/lib/validators";

// GET /api/announcements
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
      whereCondition = {
        course: {
          enrollments: {
            some: { userId, status: "APPROVED" },
          },
        },
      };
    } else if (role === "TEACHER") {
      whereCondition = {
        course: {
          teacherId: userId,
        },
      };
    }

    const announcements = await prisma.announcement.findMany({
      where: whereCondition,
      include: {
        course: {
          select: { id: true, title: true },
        },
        author: {
          select: { id: true, name: true, role: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(announcements);
  } catch (error) {
    console.error("Duyurular listelenirken hata:", error);
    return NextResponse.json(
      { error: "Duyurular yüklenirken hata oluştu." },
      { status: 500 }
    );
  }
}

// POST /api/announcements
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
  }

  if (session.user.role !== "TEACHER" && session.user.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Duyuru yayınlama yetkiniz bulunmuyor." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const result = announcementSchema.safeParse(body);

    if (!result.success) {
      const errorMessage = result.error.errors[0]?.message || "Geçersiz veriler";
      return NextResponse.json({ error: errorMessage }, { status: 400 });
    }

    const { title, content, courseId } = result.data;

    // Ders sahipliği kontrolü
    const course = await prisma.course.findUnique({
      where: { id: courseId },
    });

    if (!course) {
      return NextResponse.json({ error: "Ders bulunamadı." }, { status: 404 });
    }

    if (course.teacherId !== session.user.id && session.user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Bu derse duyuru ekleme yetkiniz yok." },
        { status: 403 }
      );
    }

    const announcement = await prisma.announcement.create({
      data: {
        title,
        content,
        courseId,
        authorId: session.user.id,
      },
      include: {
        author: { select: { id: true, name: true } },
        course: { select: { id: true, title: true } },
      },
    });

    return NextResponse.json(announcement, { status: 201 });
  } catch (error) {
    console.error("Duyuru oluşturma hatası:", error);
    return NextResponse.json(
      { error: "Duyuru kaydedilirken hata oluştu." },
      { status: 500 }
    );
  }
}

