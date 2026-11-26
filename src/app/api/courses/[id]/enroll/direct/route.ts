import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

// POST /api/courses/[id]/enroll/direct - Öğretmen öğrenciyi doğrudan ekleyebilir
export async function POST(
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

    // Yetkilendirme: Yalnızca dersin öğretmeni (veya admin) öğrenciyi doğrudan ekleyebilir
    if (course.teacherId !== session.user.id && session.user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Öğrencileri doğrudan derse ekleme yetkiniz yok." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { userId } = body;

    if (!userId) {
      return NextResponse.json({ error: "Öğrenci seçilmedi." }, { status: 400 });
    }

    // Kullanıcıyı doğrula
    const targetUser = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!targetUser) {
      return NextResponse.json({ error: "Kullanıcı bulunamadı." }, { status: 404 });
    }

    // Mevcut kayıt var mı?
    const existing = await prisma.enrollment.findUnique({
      where: {
        userId_courseId: {
          userId,
          courseId,
        },
      },
    });

    let enrollment;
    if (existing) {
      enrollment = await prisma.enrollment.update({
        where: { id: existing.id },
        data: { status: "APPROVED" },
      });
    } else {
      enrollment = await prisma.enrollment.create({
        data: {
          userId,
          courseId,
          status: "APPROVED",
        },
      });
    }

    return NextResponse.json({
      message: `${targetUser.name} derse doğrudan eklendi!`,
      enrollment,
    });
  } catch (error) {
    console.error("Öğrenci ekleme hatası:", error);
    return NextResponse.json(
      { error: "Öğrenci eklenirken bir hata oluştu." },
      { status: 500 }
    );
  }
}

