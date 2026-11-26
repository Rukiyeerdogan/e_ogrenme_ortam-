import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

// GET /api/announcements/[id]
export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
  }

  try {
    const announcement = await prisma.announcement.findUnique({
      where: { id: params.id },
      include: {
        author: { select: { id: true, name: true } },
        course: { select: { id: true, title: true, teacherId: true } },
      },
    });

    if (!announcement) {
      return NextResponse.json({ error: "Duyuru bulunamadı." }, { status: 404 });
    }

    return NextResponse.json(announcement);
  } catch (error) {
    return NextResponse.json({ error: "Duyuru alınamadı." }, { status: 500 });
  }
}

// PUT /api/announcements/[id]
// Yetkilendirme: Duyuruyu yalnızca o duyuruyu yazan öğretmen (veya admin) düzenleyebilir!
export async function PUT(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
  }

  try {
    const announcement = await prisma.announcement.findUnique({
      where: { id: params.id },
    });

    if (!announcement) {
      return NextResponse.json({ error: "Duyuru bulunamadı." }, { status: 404 });
    }

    // Yetkilendirme kontrolü: Yalnızca duyuruyu yazan öğretmen veya admin düzenleyebilir
    if (announcement.authorId !== session.user.id && session.user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Bu duyuruyu yalnızca yazan öğretmen düzenleyebilir." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { title, content } = body;

    const updated = await prisma.announcement.update({
      where: { id: params.id },
      data: {
        title: title !== undefined ? title.trim() : announcement.title,
        content: content !== undefined ? content : announcement.content,
      },
    });

    return NextResponse.json({
      message: "Duyuru başarıyla güncellendi.",
      announcement: updated,
    });
  } catch (error) {
    console.error("Duyuru güncelleme hatası:", error);
    return NextResponse.json(
      { error: "Duyuru güncellenirken hata oluştu." },
      { status: 500 }
    );
  }
}

// DELETE /api/announcements/[id]
// Yetkilendirme: Duyuruyu yalnızca o duyuruyu yazan öğretmen (veya admin) silebilir!
export async function DELETE(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
  }

  try {
    const announcement = await prisma.announcement.findUnique({
      where: { id: params.id },
    });

    if (!announcement) {
      return NextResponse.json({ error: "Duyuru bulunamadı." }, { status: 404 });
    }

    // Yetkilendirme kontrolü: Yalnızca duyuruyu yazan öğretmen veya admin silebilir
    if (announcement.authorId !== session.user.id && session.user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Bu duyuruyu yalnızca yazan öğretmen silebilir." },
        { status: 403 }
      );
    }

    await prisma.announcement.delete({
      where: { id: params.id },
    });

    return NextResponse.json({ message: "Duyuru başarıyla silindi." });
  } catch (error) {
    console.error("Duyuru silme hatası:", error);
    return NextResponse.json(
      { error: "Duyuru silinirken hata oluştu." },
      { status: 500 }
    );
  }
}
