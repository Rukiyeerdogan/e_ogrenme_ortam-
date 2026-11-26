import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

// POST /api/courses/[id]/enroll - Öğrenci katılma isteği gönderir (status: PENDING)
export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
  }

  // Yetkilendirme: Öğrenci yalnızca kendi adına istek gönderebilir
  const userId = session.user.id;
  const courseId = params.id;

  try {
    const course = await prisma.course.findUnique({
      where: { id: courseId },
    });

    if (!course) {
      return NextResponse.json({ error: "Ders bulunamadı." }, { status: 404 });
    }

    if (!course.published && session.user.role === "STUDENT") {
      return NextResponse.json(
        { error: "Bu ders henüz kayıtlara açık değildir." },
        { status: 400 }
      );
    }

    // Yetkilendirme: Aynı derse birden fazla istek gönderilemez
    const existing = await prisma.enrollment.findUnique({
      where: {
        userId_courseId: {
          userId,
          courseId,
        },
      },
    });

    if (existing) {
      if (existing.status === "PENDING") {
        return NextResponse.json(
          { error: "Bu derse katılım isteğiniz zaten beklemededir." },
          { status: 400 }
        );
      }
      if (existing.status === "APPROVED") {
        return NextResponse.json(
          { error: "Bu derse zaten kayıtlısınız." },
          { status: 400 }
        );
      }
      if (existing.status === "REJECTED") {
        // Reddedilmiş isteği tekrar beklemeye alalım
        const updated = await prisma.enrollment.update({
          where: { id: existing.id },
          data: { status: "PENDING" },
        });
        return NextResponse.json({
          message: "Katılım isteğiniz tekrar gönderildi.",
          enrollment: updated,
        });
      }
    }

    // Yeni istek oluştur
    const enrollment = await prisma.enrollment.create({
      data: {
        userId,
        courseId,
        status: "PENDING", // Onay bekliyor
      },
    });

    return NextResponse.json(
      {
        message: "Derse katılım isteğiniz öğretmene iletildi. Onaylandığında ders içeriğine erişebileceksiniz.",
        enrollment,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Derse kayıt isteği hatası:", error);
    return NextResponse.json(
      { error: "İstek gönderilirken bir hata oluştu." },
      { status: 500 }
    );
  }
}

// PUT /api/courses/[id]/enroll - Öğretmen istekleri onaylar veya reddeder
export async function PUT(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
  }

  const courseId = params.id;

  try {
    const course = await prisma.course.findUnique({
      where: { id: courseId },
    });

    if (!course) {
      return NextResponse.json({ error: "Ders bulunamadı." }, { status: 404 });
    }

    // Yetkilendirme: Yalnızca dersin öğretmeni (veya admin) istekleri onaylayıp reddedebilir
    if (course.teacherId !== session.user.id && session.user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Katılım isteklerini yalnızca dersin öğretmeni yönetebilir." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { userId, action } = body; // action: "APPROVE" | "REJECT"

    if (!userId || !["APPROVE", "REJECT"].includes(action)) {
      return NextResponse.json(
        { error: "Geçersiz istek parametreleri." },
        { status: 400 }
      );
    }

    const newStatus = action === "APPROVE" ? "APPROVED" : "REJECTED";

    const enrollment = await prisma.enrollment.update({
      where: {
        userId_courseId: {
          userId,
          courseId,
        },
      },
      data: {
        status: newStatus,
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
    });

    return NextResponse.json({
      message:
        action === "APPROVE"
          ? `${enrollment.user.name} derse başarıyla kabul edildi.`
          : `${enrollment.user.name} isimli öğrencinin isteği reddedildi.`,
      enrollment,
    });
  } catch (error) {
    console.error("İstek yanıtlama hatası:", error);
    return NextResponse.json(
      { error: "İşlem yapılırken bir hata oluştu." },
      { status: 500 }
    );
  }
}

// DELETE /api/courses/[id]/enroll:
// - Öğrenci: Bekleyen isteğini geri çeker VEYA dersten ayrılır
// - Öğretmen: Öğrenciyi dersten çıkarır (query params: ?userId=...)
export async function DELETE(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
  }

  const courseId = params.id;
  const { searchParams } = new URL(req.url);
  const targetUserId = searchParams.get("userId");

  try {
    const course = await prisma.course.findUnique({
      where: { id: courseId },
    });

    if (!course) {
      return NextResponse.json({ error: "Ders bulunamadı." }, { status: 404 });
    }

    // Eğer hedef kullanıcı belirtilmişse, bunu yalnızca öğretmen yapabilir (öğrenciyi çıkarma)
    if (targetUserId && targetUserId !== session.user.id) {
      if (course.teacherId !== session.user.id && session.user.role !== "ADMIN") {
        return NextResponse.json(
          { error: "Öğrencileri dersten çıkarma yetkiniz yok." },
          { status: 403 }
        );
      }

      await prisma.enrollment.delete({
        where: {
          userId_courseId: {
            userId: targetUserId,
            courseId,
          },
        },
      });

      return NextResponse.json({ message: "Öğrenci dersten çıkarıldı." });
    }

    // Kullanıcı kendi isteğini geri çekiyor veya kendi kaydını siliyor (dersten ayrılıyor)
    await prisma.enrollment.delete({
      where: {
        userId_courseId: {
          userId: session.user.id,
          courseId,
        },
      },
    });

    return NextResponse.json({
      message: "Dersteki kaydınız/isteğiniz başarıyla kaldırıldı.",
    });
  } catch (error) {
    console.error("Kayıt silme hatası:", error);
    return NextResponse.json(
      { error: "İşlem sırasında bir hata oluştu." },
      { status: 500 }
    );
  }
}
