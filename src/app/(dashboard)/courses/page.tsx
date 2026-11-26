"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { Card, CardBody } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import {
  BookOpen,
  PlusCircle,
  Users,
  CheckCircle2,
  Clock,
  XCircle,
  ArrowRight,
} from "lucide-react";

export default function CoursesPage() {
  const { data: session } = useSession();
  const role = session?.user?.role;
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadCourses() {
      try {
        const res = await fetch("/api/courses");
        if (res.ok) {
          const data = await res.json();
          setCourses(data);
        }
      } catch (err) {
        console.error("Dersler yüklenirken hata:", err);
      } finally {
        setLoading(false);
      }
    }

    loadCourses();
  }, []);

  const getStatusBadge = (status: string | null) => {
    switch (status) {
      case "APPROVED":
        return (
          <Badge variant="success" className="text-xs font-bold py-1 px-2.5">
            <CheckCircle2 className="w-3.5 h-3.5 mr-1 inline" /> Kayıtlısınız
          </Badge>
        );
      case "PENDING":
        return (
          <Badge variant="warning" className="text-xs font-bold py-1 px-2.5">
            <Clock className="w-3.5 h-3.5 mr-1 inline" /> İstek Beklemede
          </Badge>
        );
      case "REJECTED":
        return (
          <Badge variant="danger" className="text-xs font-bold py-1 px-2.5">
            <XCircle className="w-3.5 h-3.5 mr-1 inline" /> İstek Reddedildi
          </Badge>
        );
      default:
        return (
          <Badge variant="default" className="text-xs font-semibold py-1 px-2.5">
            Kayıtlı Değilsiniz
          </Badge>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Başlık ve Eylem Butonu */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-foreground flex items-center gap-2">
            <BookOpen className="w-8 h-8 text-primary" /> Robotik & Kodlama Atölyeleri
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Herkes ders başlığını, kısa açıklamasını ve katılım durumunu görebilir.
          </p>
        </div>

        {(role === "TEACHER" || role === "ADMIN") && (
          <Link href="/courses/new">
            <Button className="shadow-lg shadow-primary/20 font-bold">
              <PlusCircle className="w-5 h-5 mr-1.5" /> Yeni Ders Oluştur
            </Button>
          </Link>
        )}
      </div>

      {/* Ders Listesi */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-64 rounded-2xl bg-card border border-border animate-pulse"
            />
          ))}
        </div>
      ) : courses.length === 0 ? (
        <Card className="text-center py-16">
          <CardBody className="flex flex-col items-center">
            <div className="w-20 h-20 rounded-3xl bg-primary/10 flex items-center justify-center text-4xl mb-4">
              🤖
            </div>
            <h3 className="text-xl font-bold text-foreground mb-1">
              Henüz yayınlanmış bir ders bulunmuyor!
            </h3>
            <p className="text-muted-foreground text-sm max-w-sm mb-6">
              Yeni robotik atölyeleri yakında eklenecektir.
            </p>
            {(role === "TEACHER" || role === "ADMIN") && (
              <Link href="/courses/new">
                <Button>İlk Dersi Siz Ekleyin</Button>
              </Link>
            )}
          </CardBody>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {courses.map((course) => (
            <Card
              key={course.id}
              className="flex flex-col h-full hover:shadow-xl hover:border-primary/50 transition-all duration-200 group"
            >
              <CardBody className="p-6 flex-1 flex flex-col">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-xs font-bold text-muted-foreground">
                    👨‍🏫 {course.teacher?.name}
                  </span>
                  {getStatusBadge(course.enrollmentStatus)}
                </div>

                <h3 className="text-xl font-black text-foreground group-hover:text-primary transition-colors line-clamp-2 mb-2">
                  {course.title}
                </h3>

                <p className="text-muted-foreground text-sm line-clamp-3 mb-6 flex-1">
                  {course.shortDescription || "Bu ders için henüz kısa bir açıklama girilmemiş."}
                </p>

                <div className="pt-4 border-t border-border flex items-center justify-between text-xs text-muted-foreground mb-4">
                  <div className="flex items-center gap-1.5 font-semibold text-foreground">
                    <Users className="w-4 h-4 text-primary" />
                    <span>{course._count?.enrollments || 0} Kayıtlı Öğrenci</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span>📖 {course._count?.lessons || 0} Konu</span>
                    <span>📝 {course._count?.assignments || 0} Ödev</span>
                  </div>
                </div>

                <Link href={`/courses/${course.id}`} className="w-full">
                  <Button
                    variant={course.isEnrolled ? "primary" : "secondary"}
                    className="w-full font-bold"
                  >
                    {course.isEnrolled ? "Derse Git" : "Ders Detayı"}{" "}
                    <ArrowRight className="w-4 h-4 ml-1" />
                  </Button>
                </Link>
              </CardBody>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
