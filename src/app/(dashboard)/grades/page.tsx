"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { RichTextViewer } from "@/components/editor/RichTextViewer";
import {
  Award,
  BookOpen,
  Calendar,
  Clock,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  MessageSquare,
} from "lucide-react";

export default function GradesPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadGrades() {
      try {
        const res = await fetch("/api/grades");
        if (res.ok) {
          const json = await res.json();
          setData(json);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }

    loadGrades();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <p className="text-muted-foreground animate-pulse">Notlarınız yükleniyor...</p>
      </div>
    );
  }

  const stats = data?.stats || { totalSubmissions: 0, gradedCount: 0, pendingCount: 0, averageScore: 0 };
  const gradedList = data?.gradedSubmissions || [];
  const pendingList = data?.pendingSubmissions || [];

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Başlık */}
      <div>
        <h1 className="text-3xl font-black text-foreground flex items-center gap-2">
          <Award className="w-8 h-8 text-amber-500" /> Notlarım & Başarı Karnem
        </h1>
        <p className="text-muted-foreground text-sm mt-1">
          Teslim ettiğiniz ödevlerin puanlarını, öğretmen geri bildirimlerini ve genel başarı ortalamanızı inceleyin.
        </p>
      </div>

      {/* İstatistik Kartları */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardBody className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-muted-foreground uppercase">Genel Ortalama</p>
              <h3 className="text-3xl font-black text-primary mt-1">
                %{stats.averageScore}
              </h3>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-primary/15 text-primary flex items-center justify-center text-xl font-bold">
              🏆
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-muted-foreground uppercase">Puanlanan Ödevler</p>
              <h3 className="text-3xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
                {stats.gradedCount}
              </h3>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 text-emerald-600 flex items-center justify-center text-xl font-bold">
              ⭐
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-muted-foreground uppercase">Not Bekleyenler</p>
              <h3 className="text-3xl font-black text-blue-500 mt-1">
                {stats.pendingCount}
              </h3>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-blue-500/15 text-blue-500 flex items-center justify-center text-xl font-bold">
              ⏳
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-muted-foreground uppercase">Toplam Teslim</p>
              <h3 className="text-3xl font-black text-foreground mt-1">
                {stats.totalSubmissions}
              </h3>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-purple-500/15 text-purple-600 flex items-center justify-center text-xl font-bold">
              📝
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Puanlanan Ödevler Listesi */}
      <div className="space-y-4">
        <h2 className="text-2xl font-black text-foreground flex items-center gap-2">
          <CheckCircle2 className="w-6 h-6 text-emerald-500" /> Puanlanan Ödevler ({gradedList.length})
        </h2>

        {gradedList.length === 0 ? (
          <Card className="text-center py-12">
            <CardBody className="flex flex-col items-center">
              <div className="w-16 h-16 rounded-2xl bg-muted/40 flex items-center justify-center text-3xl mb-3">
                🎯
              </div>
              <p className="text-muted-foreground text-sm font-semibold">
                Henüz öğretmeniniz tarafından puanlanan bir ödeviniz bulunmuyor.
              </p>
            </CardBody>
          </Card>
        ) : (
          <div className="space-y-4">
            {gradedList.map((sub: any) => (
              <Card key={sub.id} className="border-2 border-emerald-500/20 shadow-sm">
                <CardBody className="p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-primary bg-primary/10 px-2.5 py-0.5 rounded-md">
                          {sub.assignment?.course?.title}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          👨‍🏫 {sub.assignment?.course?.teacher?.name}
                        </span>
                      </div>
                      <h3 className="text-xl font-black text-foreground">
                        {sub.assignment?.title}
                      </h3>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400 block">
                          {sub.grade} / {sub.assignment?.maxGrade}
                        </span>
                        <span className="text-[11px] text-muted-foreground font-semibold">
                          Puan Verildi
                        </span>
                      </div>

                      <Link href={`/assignments/${sub.assignmentId}`}>
                        <Button size="sm" variant="secondary" className="font-bold">
                          Ödevi Aç →
                        </Button>
                      </Link>
                    </div>
                  </div>

                  {/* Öğretmen Geri Bildirimi */}
                  {sub.feedback ? (
                    <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 space-y-1.5">
                      <h4 className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase flex items-center gap-1.5">
                        <MessageSquare className="w-3.5 h-3.5" /> Öğretmeninizin Geri Bildirimi:
                      </h4>
                      <RichTextViewer content={sub.feedback} />
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground italic">
                      Geri bildirim metni eklenmemiş.
                    </p>
                  )}
                </CardBody>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Not Bekleyen Ödevler */}
      {pendingList.length > 0 && (
        <div className="space-y-4 pt-4 border-t border-border">
          <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
            <Clock className="w-5 h-5 text-blue-500" /> Değerlendirme Bekleyen Teslimleriniz ({pendingList.length})
          </h2>

          <div className="space-y-3">
            {pendingList.map((sub: any) => (
              <Card key={sub.id} className="bg-muted/20 border border-border">
                <CardBody className="p-4 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-primary">{sub.assignment?.course?.title}</span>
                    <h4 className="font-bold text-foreground text-base">{sub.assignment?.title}</h4>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Teslim Tarihi: {new Date(sub.submittedAt).toLocaleDateString("tr-TR")}
                    </p>
                  </div>

                  <Link href={`/assignments/${sub.assignmentId}`}>
                    <Button size="sm" variant="ghost" className="font-bold text-xs">
                      Teslimi Gör →
                    </Button>
                  </Link>
                </CardBody>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

