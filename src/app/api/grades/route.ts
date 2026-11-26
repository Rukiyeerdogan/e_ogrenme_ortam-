import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

// GET /api/grades - Öğrencinin "Notlarım" ekranı için puanlarını ve geri bildirimlerini getirir
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
  }

  const userId = session.user.id;

  try {
    const submissions = await prisma.submission.findMany({
      where: { studentId: userId },
      include: {
        assignment: {
          include: {
            course: {
              select: { id: true, title: true, teacher: { select: { id: true, name: true } } },
            },
          },
        },
      },
      orderBy: { submittedAt: "desc" },
    });

    const gradedSubmissions = submissions.filter((s) => s.grade !== null);
    const pendingSubmissions = submissions.filter((s) => s.grade === null);

    // İstatistikler
    const totalScore = gradedSubmissions.reduce((sum, s) => sum + (s.grade || 0), 0);
    const totalMax = gradedSubmissions.reduce((sum, s) => sum + (s.assignment.maxGrade || 100), 0);
    const average = totalMax > 0 ? Math.round((totalScore / totalMax) * 100) : 0;

    return NextResponse.json({
      submissions,
      gradedSubmissions,
      pendingSubmissions,
      stats: {
        totalSubmissions: submissions.length,
        gradedCount: gradedSubmissions.length,
        pendingCount: pendingSubmissions.length,
        averageScore: average,
      },
    });
  } catch (error) {
    console.error("Notlar getirilirken hata:", error);
    return NextResponse.json(
      { error: "Notlar yüklenirken hata oluştu." },
      { status: 500 }
    );
  }
}

