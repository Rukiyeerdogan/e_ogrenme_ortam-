import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { profileSchema } from "@/lib/validators";

// GET /api/profile - Üyeler kendi profillerini görüntüleyebilir
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      about: true,
      avatar: true,
      createdAt: true,
    },
  });

  if (!user) {
    return NextResponse.json({ error: "Kullanıcı bulunamadı" }, { status: 404 });
  }

  return NextResponse.json(user);
}

// PUT /api/profile - Üyeler kendi adını ve "hakkında" alanını düzenleyebilir
export async function PUT(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const result = profileSchema.safeParse(body);

    if (!result.success) {
      const errorMessage = result.error.errors[0]?.message || "Geçersiz veriler";
      return NextResponse.json({ error: errorMessage }, { status: 400 });
    }

    const { name, about } = result.data;

    // Yalnızca oturum açmış kendi profilini güncelleyebilir
    const updatedUser = await prisma.user.update({
      where: { id: session.user.id },
      data: {
        name,
        about: about || null,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        about: true,
        avatar: true,
      },
    });

    return NextResponse.json({
      message: "Profil başarıyla güncellendi",
      user: updatedUser,
    });
  } catch (error) {
    console.error("Profil güncelleme hatası:", error);
    return NextResponse.json(
      { error: "Profil güncellenirken bir hata oluştu" },
      { status: 500 }
    );
  }
}

// DELETE /api/profile - Üye kendi hesabını silebilir
export async function DELETE() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  }

  try {
    await prisma.user.delete({
      where: { id: session.user.id },
    });

    return NextResponse.json({ message: "Hesabınız başarıyla silindi." });
  } catch (error) {
    console.error("Hesap silme hatası:", error);
    return NextResponse.json(
      { error: "Hesabınız silinirken bir hata oluştu." },
      { status: 500 }
    );
  }
}
