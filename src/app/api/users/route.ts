import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

// GET /api/users - Öğretmen ve Admin tüm üyeleri listeleyebilir
export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
  }

  // Yetkilendirme: Üye listesi yalnızca öğretmen ve yöneticiye açıktır
  if (session.user.role !== "TEACHER" && session.user.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Üye listesini görüntüleme yetkiniz yok. Bu alan yalnızca öğretmenlere açıktır." },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") || "";

  try {
    const users = await prisma.user.findMany({
      where: q
        ? {
            OR: [
              { name: { contains: q } },
              { email: { contains: q } },
            ],
          }
        : undefined,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        about: true,
        createdAt: true,
        _count: {
          select: {
            courses: true,
            enrollments: true,
            submissions: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(users);
  } catch (error) {
    console.error("Üyeler listelenirken hata:", error);
    return NextResponse.json(
      { error: "Üye listesi alınırken hata oluştu." },
      { status: 500 }
    );
  }
}
