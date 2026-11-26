"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { Card, CardBody } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import {
  ClipboardList,
  Calendar,
  CheckCircle2,
  Clock,
  ArrowRight,
  AlertCircle,
  Award,
} from "lucide-react";

export default function AssignmentsPage() {
  const { data: session } = useSession();
  const role = session?.user?.role;
  const [assignments, setAssignments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadAssignments() {
      try {
        const res = await fetch("/api/assignments");
        if (res.ok) {
          const data = await res.json();
          setAssignments(data);
        }
      } catch (err) {
        console.error("Ödevler yüklenirken hata:", err);
      } finally {
        setLoading(false);
      }
    }

    loadAssignments();
  }, []);

  const getStatusBadge = (assignment: any) => {
    // Açık / Süresi Geçti durumu
    if (assignment.isOverdue) {
      return (
        <Badge variant="danger" className="text-xs font-bold py-0.5 px-2.5">
          Süresi Geçti ⚠️
        </Badge>
      );
    }
    return (
      <Badge variant="success" className="text-xs font-bold py-0.5 px-2.5">
        Açık (Teslim Edilebilir) ✓
      </Badge>
    );
  };

  const getStudentSubmissionBadge = (assignment: any) => {
    if (role !== "STUDENT") return null;

    if (assignment.mySubmission) {
      if (assignment.mySubmission.hasGrade) {
        return (
          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/15 px-2.5 py-1 rounded-full">
            <Award className="w-3.5 h-3.5" /> Puan: {assignment.mySubmission.grade}/{assignment.maxGrade}
          </span>
        );
      }
      return (
        <span className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-500/15 px-2.5 py-1 rounded-full">
          <Clock className="w-3.5 h-3.5" /> Teslim Edildi (Puan Bekleniyor)
        </span>
      );
    }

    if (assignment.isOverdue) {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-bold text-red-600 dark:text-red-400 bg-red-500/15 px-2.5 py-1 rounded-full">
          <AlertCircle className="w-3.5 h-3.5" /> Teslim Edilmedi
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 dark:text-amber-400 bg-amber-500/15 px-2.5 py-1 rounded-full">
        ⏳ Teslim Bekleniyor
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-foreground flex items-center gap-2">
            <ClipboardList className="w-8 h-8 text-purple-500" /> Atölye Görevleri & Ödevler
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            {role === "STUDENT"
              ? "Kayıtlı olduğunuz derslerdeki ödevleri son teslim tarihine göre takip edin."
              : "Derslerinizdeki ödevleri, teslim durumlarını ve öğrenci puanlarını yönetin."}
          </p>
        </div>

        {role === "STUDENT" && (
          <Link href="/grades">
            <Button variant="secondary" className="font-bold shadow-sm">
              <Award className="w-4 h-4 mr-1.5" /> Notlarım & Karnem
            </Button>
          </Link>
        )}
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-28 rounded-2xl bg-card border border-border animate-pulse"
            />
          ))}
        </div>
      ) : assignments.length === 0 ? (
        <Card className="text-center py-16">
          <CardBody className="flex flex-col items-center">
            <div className="w-20 h-20 rounded-3xl bg-purple-500/10 flex items-center justify-center text-4xl mb-4 text-purple-600">
              📋
            </div>
            <h3 className="text-xl font-bold text-foreground mb-1">
              Henüz bir ödev veya görev bulunmuyor!
            </h3>
            <p className="text-muted-foreground text-sm max-w-sm mb-4">
              {role === "STUDENT"
                ? "Derslerinize yeni görevler eklendiğinde burada son teslim tarihine göre listelenecektir."
                : "Ders detay sayfalarından öğrencilerinize yeni ödevler atayabilirsiniz."}
            </p>
          </CardBody>
        </Card>
      ) : (
        <div className="space-y-4">
          {assignments.map((assignment) => (
            <Card
              key={assignment.id}
              className={`hover:border-purple-400/50 hover:shadow-md transition-all duration-200 ${
                assignment.isOverdue ? "border-red-500/20" : ""
              }`}
            >
              <CardBody className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-2 flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-primary bg-primary/10 px-2.5 py-0.5 rounded-md">
                      {assignment.course?.title}
                    </span>
                    {getStatusBadge(assignment)}
                    {getStudentSubmissionBadge(assignment)}
                    <span className="text-xs font-semibold text-muted-foreground bg-muted/40 px-2 py-0.5 rounded-md">
                      Maksimum: {assignment.maxGrade} Puan
                    </span>
                  </div>

                  <h3 className="text-xl font-bold text-foreground truncate">
                    {assignment.title}
                  </h3>

                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {assignment.description
                      ? assignment.description.replace(/<[^>]+>/g, "")
                      : "Açıklama belirtilmemiş."}
                  </p>

                  <div className="flex items-center gap-4 text-xs text-muted-foreground font-semibold pt-1">
                    {assignment.dueDate && (
                      <div className={`flex items-center gap-1.5 ${assignment.isOverdue ? "text-destructive font-bold" : ""}`}>
                        <Calendar className="w-3.5 h-3.5" />
                        <span>
                          Son Teslim Tarihi:{" "}
                          {new Date(assignment.dueDate).toLocaleDateString("tr-TR", {
                            day: "numeric",
                            month: "long",
                            year: "numeric",
                          })}
                        </span>
                      </div>
                    )}

                    {role !== "STUDENT" && (
                      <span className="text-foreground font-bold">
                        👥 {assignment.submissionCount} Teslim Alındı
                      </span>
                    )}
                  </div>
                </div>

                <div className="shrink-0 flex items-center">
                  <Link href={`/assignments/${assignment.id}`}>
                    <Button
                      variant={
                        role === "STUDENT" && !assignment.mySubmission
                          ? assignment.isOverdue
                            ? "ghost"
                            : "primary"
                          : "secondary"
                      }
                      className="font-bold whitespace-nowrap"
                    >
                      {role === "STUDENT"
                        ? assignment.mySubmission
                          ? "Teslimimi Gör"
                          : assignment.isOverdue
                          ? "Detayı Gör"
                          : "Ödevi Yap"
                        : "Teslimleri & Notları Yönet"}{" "}
                      <ArrowRight className="w-4 h-4 ml-1" />
                    </Button>
                  </Link>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
