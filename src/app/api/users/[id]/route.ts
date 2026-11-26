import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

// PUT /api/users/[id] - Yalnızca öğretmen (ve admin) üyelerin rollerini değiştirebilir
export async function PUT(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
  }

  // Rol değiştirme yetkisi yalnızca öğretmen ve admine aittir
  if (session.user.role !== "TEACHER" && session.user.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Yalnızca öğretmenler üyelerin rollerini değiştirebilir." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const { role } = body;

    if (!role || !["STUDENT", "TEACHER", "ADMIN"].includes(role)) {
      return NextResponse.json({ error: "Geçersiz rol seçimi." }, { status: 400 });
    }

    const updatedUser = await prisma.user.update({
      where: { id: params.id },
      data: { role },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });

    return NextResponse.json(updatedUser);
  } catch (error) {
    console.error("Rol güncelleme hatası:", error);
    return NextResponse.json(
      { error: "Rol güncellenirken hata oluştu." },
      { status: 500 }
    );
  }
}

// DELETE /api/users/[id] - Öğretmen başka bir üyenin hesabını silebilir, üye kendi hesabını silebilir
export async function DELETE(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
  }

  const currentUserId = session.user.id;
  const isTeacherOrAdmin =
    session.user.role === "TEACHER" || session.user.role === "ADMIN";
  const isSelf = currentUserId === params.id;

  // Yetki kontrolü: Üye kendi hesabını, öğretmen ise başka bir üyenin hesabını silebilir!
  if (!isSelf && !isTeacherOrAdmin) {
    return NextResponse.json(
      { error: "Bu hesabı silme yetkiniz yok." },
      { status: 403 }
    );
  }

  try {
    // Cascade delete sayesinde ilişkili katılımlar, ödevler, teslimler vb. temizlenir
    await prisma.user.delete({
      where: { id: params.id },
    });

    return NextResponse.json({
      message: "Hesap ve ilişkili tüm kayıtlar başarıyla silindi.",
    });
  } catch (error) {
    console.error("Kullanıcı silme hatası:", error);
    return NextResponse.json(
      { error: "Kullanıcı silinirken bir hata oluştu." },
      { status: 500 }
    );
  }
}
