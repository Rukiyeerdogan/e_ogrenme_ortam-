"use client";

import React, { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { Card, CardBody } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  BookOpen,
  ClipboardList,
  Bell,
  Users,
  Award,
  Sparkles,
  ArrowRight,
  PlusCircle,
} from "lucide-react";

interface DashboardStats {
  totalCourses: number;
  totalAssignments: number;
  pendingAssignments?: number;
  totalAnnouncements: number;
  totalUsers?: number;
  totalStudents?: number;
  recentAnnouncements: any[];
  recentCourses: any[];
}

export default function DashboardPage() {
  const { data: session } = useSession();
  const role = session?.user?.role;
  const [stats, setStats] = useState<DashboardStats>({
    totalCourses: 0,
    totalAssignments: 0,
    totalAnnouncements: 0,
    recentAnnouncements: [],
    recentCourses: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDashboardData() {
      try {
        const [coursesRes, assignmentsRes, announcementsRes] = await Promise.all([
          fetch("/api/courses"),
          fetch("/api/assignments"),
          fetch("/api/announcements"),
        ]);

        const courses = coursesRes.ok ? await coursesRes.json() : [];
        const assignments = assignmentsRes.ok ? await assignmentsRes.json() : [];
        const announcements = announcementsRes.ok ? await announcementsRes.json() : [];

        let usersCount = 0;
        if (role === "ADMIN") {
          const usersRes = await fetch("/api/users");
          if (usersRes.ok) {
            const users = await usersRes.json();
            usersCount = users.length;
          }
        }

        setStats({
          totalCourses: Array.isArray(courses) ? courses.length : 0,
          totalAssignments: Array.isArray(assignments) ? assignments.length : 0,
          totalAnnouncements: Array.isArray(announcements) ? announcements.length : 0,
          totalUsers: usersCount,
          recentAnnouncements: Array.isArray(announcements) ? announcements.slice(0, 5) : [],
          recentCourses: Array.isArray(courses) ? courses.slice(0, 3) : [],
        });
      } catch (err) {
        console.error("Dashboard veri yükleme hatası:", err);
      } finally {
        setLoading(false);
      }
    }

    loadDashboardData();
  }, [role]);

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Karşılama Banner'ı */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-orange-400 via-primary to-purple-500 p-6 md:p-10 text-white shadow-xl shadow-primary/10">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/20 backdrop-blur-md text-sm font-semibold mb-3">
            <Sparkles className="w-4 h-4 text-yellow-300" />
            <span>RoboKod Öğrenme Alanı</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-black tracking-tight mb-2">
            Hoş geldin, {session?.user?.name}! 🤖
          </h1>
          <p className="text-white/90 text-base md:text-lg">
            {role === "STUDENT" &&
              "Bugün robotların dünyasında yeni bir maceraya atılmaya hazır mısın? Derslerini incele ve projeni kodla!"}
            {role === "TEACHER" &&
              "Geleceğin mucitlerine rehberlik ediyorsun. Yeni dersler ekleyebilir ve ödev teslimlerini değerlendirebilirsin."}
            {role === "ADMIN" &&
              "RoboKod Atölyesi yönetim konsolu. Kullanıcıları, dersleri ve tüm platform aktivitelerini buradan yönetebilirsin."}
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/courses">
              <Button
                variant="secondary"
                size="md"
                className="bg-white text-orange-600 hover:bg-orange-50 font-bold shadow-md"
              >
                Dersleri Keşfet <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            </Link>

            {(role === "TEACHER" || role === "ADMIN") && (
              <Link href="/courses/new">
                <Button
                  variant="primary"
                  size="md"
                  className="bg-purple-900/40 hover:bg-purple-900/60 text-white border border-white/20 font-bold"
                >
                  <PlusCircle className="w-4 h-4 mr-1" /> Yeni Ders Ekle
                </Button>
              </Link>
            )}
          </div>
        </div>

        {/* Dekoratif Robot Emojileri */}
        <div className="absolute right-4 -bottom-6 text-8xl md:text-9xl opacity-20 select-none pointer-events-none transform rotate-12">
          🤖
        </div>
      </div>

      {/* İstatistik Kartları */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        <Card className="hover:scale-[1.02] transition-transform">
          <CardBody className="p-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-muted-foreground">
                {role === "STUDENT" ? "Kayıtlı Derslerim" : "Toplam Ders"}
              </p>
              <h3 className="text-3xl font-black text-foreground mt-1">
                {loading ? "..." : stats.totalCourses}
              </h3>
            </div>
            <div className="w-14 h-14 rounded-2xl bg-orange-500/15 text-orange-600 flex items-center justify-center text-2xl">
              <BookOpen className="w-7 h-7" />
            </div>
          </CardBody>
        </Card>

        <Card className="hover:scale-[1.02] transition-transform">
          <CardBody className="p-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-muted-foreground">
                Ödevler & Görevler
              </p>
              <h3 className="text-3xl font-black text-foreground mt-1">
                {loading ? "..." : stats.totalAssignments}
              </h3>
            </div>
            <div className="w-14 h-14 rounded-2xl bg-purple-500/15 text-purple-600 flex items-center justify-center text-2xl">
              <ClipboardList className="w-7 h-7" />
            </div>
          </CardBody>
        </Card>

        <Card className="hover:scale-[1.02] transition-transform">
          <CardBody className="p-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-muted-foreground">
                Duyurular
              </p>
              <h3 className="text-3xl font-black text-foreground mt-1">
                {loading ? "..." : stats.totalAnnouncements}
              </h3>
            </div>
            <div className="w-14 h-14 rounded-2xl bg-blue-500/15 text-blue-600 flex items-center justify-center text-2xl">
              <Bell className="w-7 h-7" />
            </div>
          </CardBody>
        </Card>

        <Card className="hover:scale-[1.02] transition-transform">
          <CardBody className="p-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-muted-foreground">
                {role === "ADMIN" ? "Toplam Üye" : "Kodlama Rozetleri"}
              </p>
              <h3 className="text-3xl font-black text-foreground mt-1">
                {loading
                  ? "..."
                  : role === "ADMIN"
                  ? stats.totalUsers
                  : "3 🏆"}
              </h3>
            </div>
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 text-emerald-600 flex items-center justify-center text-2xl">
              {role === "ADMIN" ? (
                <Users className="w-7 h-7" />
              ) : (
                <Award className="w-7 h-7" />
              )}
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Alt Bölüm: Son Duyurular & Popüler Dersler */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Son Duyurular */}
        <Card>
          <div className="p-5 border-b border-border flex items-center justify-between">
            <h2 className="text-xl font-black text-foreground flex items-center gap-2">
              <Bell className="w-5 h-5 text-primary" /> Son Duyurular
            </h2>
            <Link
              href="/announcements"
              className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
            >
              Tümünü Gör <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <CardBody className="p-5 divide-y divide-border">
            {stats.recentAnnouncements.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">
                Henüz duyuru bulunmuyor.
              </p>
            ) : (
              stats.recentAnnouncements.map((ann) => (
                <div key={ann.id} className="py-3.5 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <h4 className="font-bold text-base text-foreground">
                      {ann.title}
                    </h4>
                    <span className="text-xs text-muted-foreground shrink-0">
                      {new Date(ann.createdAt).toLocaleDateString("tr-TR")}
                    </span>
                  </div>
                  <p className="text-xs text-secondary font-semibold mb-1">
                    {ann.course?.title}
                  </p>
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {ann.content?.replace(/<[^>]+>/g, "")}
                  </p>
                </div>
              ))
            )}
          </CardBody>
        </Card>

        {/* Dersler Önizleme */}
        <Card>
          <div className="p-5 border-b border-border flex items-center justify-between">
            <h2 className="text-xl font-black text-foreground flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-secondary" /> Öne Çıkan Atölyeler
            </h2>
            <Link
              href="/courses"
              className="text-xs font-bold text-secondary hover:underline flex items-center gap-1"
            >
              Tümünü Gör <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <CardBody className="p-5 space-y-4">
            {stats.recentCourses.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">
                Henüz ders eklenmemiş.
              </p>
            ) : (
              stats.recentCourses.map((c) => (
                <Link
                  key={c.id}
                  href={`/courses/${c.id}`}
                  className="block p-4 rounded-2xl bg-muted/30 hover:bg-muted/60 transition-colors border border-border/60 group"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <h4 className="font-bold text-base text-foreground group-hover:text-primary transition-colors">
                      {c.title}
                    </h4>
                    <Badge variant={c.published ? "success" : "warning"}>
                      {c.published ? "Aktif" : "Taslak"}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-2 mb-2">
                    {c.description?.replace(/<[^>]+>/g, "")}
                  </p>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>👨‍🏫 {c.teacher?.name || "Eğitmen"}</span>
                    <span>📖 {c._count?.lessons || 0} Konu</span>
                  </div>
                </Link>
              ))
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}

