"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { RichTextViewer } from "@/components/editor/RichTextViewer";
import { RichTextEditor } from "@/components/editor/RichTextEditor";
import {
  ClipboardList,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Sparkles,
  Award,
  Send,
  MessageSquare,
  Edit,
  Trash2,
  AlertCircle,
  Users,
  UserX,
  FileCheck,
} from "lucide-react";

export default function AssignmentDetailPage() {
  const params = useParams();
  const router = useRouter();
  const assignmentId = params.id as string;
  const { data: session } = useSession();
  const role = session?.user?.role;

  const [assignment, setAssignment] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTeacherTab, setActiveTeacherTab] = useState<"submitted" | "unsubmitted">("submitted");

  // Öğrenci teslim işlemleri
  const [submissionContent, setSubmissionContent] = useState("");
  const [isEditingExisting, setIsEditingExisting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);
  const [studentMessage, setStudentMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Öğretmen puanlama modalı
  const [gradingModalOpen, setGradingModalOpen] = useState(false);
  const [selectedSubmission, setSelectedSubmission] = useState<any>(null);
  const [gradeInput, setGradeInput] = useState("");
  const [feedbackInput, setFeedbackInput] = useState("");
  const [grading, setGrading] = useState(false);
  const [gradeError, setGradeError] = useState("");

  // Öğretmen ödev düzenleme modalı
  const [editAssignmentModalOpen, setEditAssignmentModalOpen] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editDueDate, setEditDueDate] = useState("");
  const [editMaxGrade, setEditMaxGrade] = useState("100");
  const [savingAssignmentEdit, setSavingAssignmentEdit] = useState(false);
  const [assignmentEditError, setAssignmentEditError] = useState("");

  const loadAssignment = async () => {
    try {
      const res = await fetch(`/api/assignments/${assignmentId}`);
      if (!res.ok) {
        if (res.status === 403 || res.status === 404) {
          router.push("/assignments");
        }
        return;
      }
      const data = await res.json();
      setAssignment(data);

      if (data.mySubmission) {
        setSubmissionContent(data.mySubmission.content || "");
      }

      setEditTitle(data.title || "");
      setEditDescription(data.description || "");
      setEditDueDate(data.dueDate ? data.dueDate.split("T")[0] : "");
      setEditMaxGrade(String(data.maxGrade || 100));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (assignmentId) {
      loadAssignment();
    }
  }, [assignmentId]);

  // Öğrenci: Teslim Gönder veya Güncelle
  const handleSubmitAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    setStudentMessage(null);

    if (!submissionContent.trim() || submissionContent === "<p></p>") {
      setStudentMessage({ type: "error", text: "Lütfen ödev yanıtınızı yazın." });
      return;
    }

    setSubmitting(true);

    try {
      // Eğer mevcut teslimi düzenliyorsa PUT /api/submissions/[id]
      if (isEditingExisting && assignment.mySubmission) {
        const res = await fetch(`/api/submissions/${assignment.mySubmission.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content: submissionContent }),
        });
        const data = await res.json();
        if (!res.ok) {
          setStudentMessage({ type: "error", text: data.error || "Güncelleme başarısız." });
        } else {
          setStudentMessage({ type: "success", text: "Tesliminiz başarıyla güncellendi! 🎉" });
          setIsEditingExisting(false);
          await loadAssignment();
        }
      } else {
        // Yeni teslim oluşturma POST /api/submissions
        const res = await fetch(`/api/submissions`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            assignmentId,
            content: submissionContent,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setStudentMessage({ type: "error", text: data.error || "Ödev teslim edilemedi." });
        } else {
          setStudentMessage({ type: "success", text: "Ödeviniz başarıyla teslim edildi! 🎉" });
          await loadAssignment();
        }
      }
    } catch (err) {
      setStudentMessage({ type: "error", text: "Bağlantı hatası oluştu." });
    } finally {
      setSubmitting(false);
    }
  };

  // Öğrenci: Teslimi Geri Çek
  const handleWithdrawSubmission = async () => {
    if (!window.confirm("Ödev tesliminizi geri çekmek istediğinize emin misiniz? Son teslim tarihine kadar tekrar teslim yapabilirsiniz.")) {
      return;
    }

    setWithdrawing(true);
    setStudentMessage(null);

    try {
      const res = await fetch(`/api/submissions/${assignment.mySubmission.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setStudentMessage({ type: "error", text: data.error || "Teslim geri çekilemedi." });
      } else {
        setStudentMessage({ type: "success", text: "Tesliminiz geri çekildi. İsterseniz tekrar teslim yapabilirsiniz." });
        setSubmissionContent("");
        setIsEditingExisting(false);
        await loadAssignment();
      }
    } catch (err) {
      setStudentMessage({ type: "error", text: "Bağlantı hatası oluştu." });
    } finally {
      setWithdrawing(false);
    }
  };

  // Öğretmen: Ödev Puanlama
  const handleOpenGradeModal = (sub: any) => {
    setSelectedSubmission(sub);
    setGradeInput(sub.grade !== null && sub.grade !== undefined ? String(sub.grade) : "");
    setFeedbackInput(sub.feedback || "");
    setGradeError("");
    setGradingModalOpen(true);
  };

  const handleSaveGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    setGradeError("");

    const parsed = parseInt(gradeInput, 10);
    if (isNaN(parsed) || parsed < 0 || parsed > (assignment.maxGrade || 100)) {
      setGradeError(`Not 0 ile maksimum puan (${assignment.maxGrade}) arasında bir sayı olmalıdır.`);
      return;
    }

    setGrading(true);

    try {
      const res = await fetch(`/api/submissions/${selectedSubmission.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          grade: parsed,
          feedback: feedbackInput,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setGradeError(data.error || "Not kaydedilemedi.");
      } else {
        setGradingModalOpen(false);
        await loadAssignment();
      }
    } catch (err) {
      setGradeError("Bağlantı hatası oluştu.");
    } finally {
      setGrading(false);
    }
  };

  // Öğretmen: Ödev Güncelleme (CRUD)
  const handleSaveAssignmentEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAssignmentEditError("");
    setSavingAssignmentEdit(true);

    try {
      const res = await fetch(`/api/assignments/${assignmentId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editTitle.trim(),
          description: editDescription,
          dueDate: editDueDate || null,
          maxGrade: parseInt(editMaxGrade, 10) || 100,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setAssignmentEditError(data.error || "Ödev güncellenemedi.");
      } else {
        setEditAssignmentModalOpen(false);
        await loadAssignment();
      }
    } catch (err) {
      setAssignmentEditError("Bağlantı hatası oluştu.");
    } finally {
      setSavingAssignmentEdit(false);
    }
  };

  // Öğretmen: Ödev Silme (CRUD)
  const handleDeleteAssignment = async () => {
    if (!window.confirm("Bu ödevi ve bağlı tüm öğrenci teslimlerini silmek istediğinize emin misiniz?")) {
      return;
    }

    try {
      const res = await fetch(`/api/assignments/${assignmentId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        router.push("/assignments");
      } else {
        const data = await res.json();
        alert(data.error || "Ödev silinemedi.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <p className="text-muted-foreground animate-pulse">Ödev yükleniyor...</p>
      </div>
    );
  }

  if (!assignment) return null;

  const mySubmission = assignment.mySubmission;
  const isOverdue = assignment.isOverdue;
  const isTeacherOrAdmin = assignment.isTeacherOrAdmin;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Üst Navigasyon & Aksiyonlar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <Link
          href="/assignments"
          className="inline-flex items-center gap-2 text-sm font-bold text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Tüm Ödevlere Dön
        </Link>

        {isTeacherOrAdmin && (
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setEditAssignmentModalOpen(true)}
              className="font-bold shadow-sm"
            >
              <Edit className="w-4 h-4 mr-1" /> Ödevi Düzenle
            </Button>
            <Button
              size="sm"
              variant="danger"
              onClick={handleDeleteAssignment}
              className="font-bold shadow-sm"
            >
              <Trash2 className="w-4 h-4 mr-1" /> Ödevi Sil
            </Button>
          </div>
        )}
      </div>

      {studentMessage && (
        <div
          className={`p-4 rounded-2xl flex items-center gap-3 text-sm font-semibold animate-in fade-in ${
            studentMessage.type === "success"
              ? "bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400"
              : "bg-destructive/15 border border-destructive/30 text-destructive"
          }`}
        >
          {studentMessage.type === "success" ? (
            <CheckCircle2 className="w-5 h-5 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 shrink-0" />
          )}
          <span>{studentMessage.text}</span>
        </div>
      )}

      {/* Ödev Başlık & Açıklama Kartı */}
      <Card className="border-2 border-border/80">
        <CardHeader className="space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <Link
              href={`/courses/${assignment.courseId}`}
              className="text-xs font-bold text-primary bg-primary/10 hover:bg-primary/20 px-3 py-1 rounded-full transition-colors"
            >
              📖 {assignment.course?.title}
            </Link>

            <div className="flex items-center gap-2 flex-wrap">
              <Badge
                variant={isOverdue ? "danger" : "success"}
                className="text-xs font-bold py-1 px-3"
              >
                {assignment.statusLabel}
              </Badge>

              <span className="text-xs font-bold text-foreground bg-muted/50 px-2.5 py-1 rounded-full">
                🎯 Maksimum: {assignment.maxGrade} Puan
              </span>
            </div>
          </div>

          <h1 className="text-3xl md:text-4xl font-black text-foreground">
            {assignment.title}
          </h1>

          {assignment.dueDate && (
            <div className={`flex items-center gap-2 text-sm font-semibold ${isOverdue ? "text-destructive" : "text-muted-foreground"}`}>
              <Calendar className="w-4 h-4" />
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
        </CardHeader>

        <CardBody className="p-6 md:p-8">
          <div className="bg-muted/30 p-5 rounded-2xl border border-border/50">
            <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-primary" /> Ödev Yönergeleri & Açıklama
            </h3>
            <RichTextViewer content={assignment.description} />
          </div>
        </CardBody>
      </Card>

      {/* ========================================================================= */}
      {/* ÖĞRENCİ GÖRÜNÜMÜ: TESLİM FORMU, DÜZENLEME, GERİ ÇEKME & NOTLANDIRMA       */}
      {/* ========================================================================= */}
      {role === "STUDENT" && (
        <Card className="border-2 border-primary/30">
          <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-border pb-4">
            <div className="flex items-center gap-2">
              <Send className="w-5 h-5 text-primary" />
              <h2 className="text-xl font-black text-foreground">
                Ödev Tesliminiz
              </h2>
            </div>

            {mySubmission && (
              <div className="flex items-center gap-2">
                {mySubmission.grade !== null ? (
                  <Badge variant="success" className="font-bold py-1 px-3 text-sm">
                    🌟 Puanınız: {mySubmission.grade} / {assignment.maxGrade}
                  </Badge>
                ) : (
                  <Badge variant="info" className="font-bold py-1 px-3 text-xs">
                    <Clock className="w-3.5 h-3.5 mr-1 inline" /> Teslim Edildi • Not Bekliyor
                  </Badge>
                )}
              </div>
            )}
          </CardHeader>

          <CardBody className="p-6 space-y-6">
            {/* Öğretmen Notu & Biçimli Geri Bildirimi */}
            {mySubmission?.feedback && (
              <div className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-foreground space-y-2">
                <div className="flex items-center gap-2 font-black text-emerald-600 dark:text-emerald-400">
                  <Award className="w-5 h-5" /> Öğretmeninizin Notu ve Geri Bildirimi:
                </div>
                <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                  {mySubmission.grade} / {assignment.maxGrade} Puan
                </div>
                <div className="pt-2 border-t border-emerald-500/20">
                  <RichTextViewer content={mySubmission.feedback} />
                </div>
              </div>
            )}

            {/* Durum 1: Henüz Teslim Edilmemiş */}
            {!mySubmission && (
              <>
                {isOverdue ? (
                  <div className="p-5 rounded-2xl bg-destructive/10 border border-destructive/20 text-destructive text-sm font-semibold flex items-center gap-3">
                    <AlertCircle className="w-6 h-6 shrink-0" />
                    <span>
                      Bu ödevin son teslim tarihi geçmiştir. Son teslim tarihi geçtikten sonra yeni teslim kabul edilmemektedir.
                    </span>
                  </div>
                ) : (
                  <form onSubmit={handleSubmitAssignment} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-2 flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-primary" />
                        Ödev Yanıtınız & Kodlama Açıklamanız (Zengin Metin Editörü)
                      </label>
                      <RichTextEditor
                        content={submissionContent}
                        onChange={setSubmissionContent}
                        placeholder="Robotik projenizi nasıl tasarladınız? Kod bloklarını, mantığınızı ve linklerinizi buraya yazın..."
                      />
                    </div>

                    <div className="flex justify-end">
                      <Button
                        type="submit"
                        loading={submitting}
                        className="font-bold px-8 shadow-md shadow-primary/20"
                      >
                        🚀 Ödevi Teslim Et
                      </Button>
                    </div>
                  </form>
                )}
              </>
            )}

            {/* Durum 2: Teslim Edilmiş */}
            {mySubmission && (
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs text-muted-foreground pb-2 border-b border-border">
                  <span>
                    Teslim Tarihi: {new Date(mySubmission.submittedAt).toLocaleDateString("tr-TR", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>

                  {/* Düzenleme ve Geri Çekme Yetkisi: Süre geçmemişse VE not verilmemişse */}
                  {assignment.canEditOrWithdraw && !isEditingExisting && (
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => setIsEditingExisting(true)}
                        className="font-bold text-xs"
                      >
                        <Edit className="w-3.5 h-3.5 mr-1" /> Teslimi Düzenle
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        loading={withdrawing}
                        onClick={handleWithdrawSubmission}
                        className="font-bold text-xs text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="w-3.5 h-3.5 mr-1" /> Geri Çek
                      </Button>
                    </div>
                  )}
                </div>

                {isEditingExisting ? (
                  <form onSubmit={handleSubmitAssignment} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-2">
                        Tesliminizi Güncelleyin (Zengin Metin Editörü):
                      </label>
                      <RichTextEditor
                        content={submissionContent}
                        onChange={setSubmissionContent}
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setIsEditingExisting(false)}
                      >
                        İptal
                      </Button>
                      <Button
                        type="submit"
                        loading={submitting}
                        className="font-bold"
                      >
                        💾 Güncellemeyi Kaydet
                      </Button>
                    </div>
                  </form>
                ) : (
                  <div className="p-5 rounded-2xl bg-muted/20 border border-border">
                    <RichTextViewer content={mySubmission.content} />
                  </div>
                )}

                {mySubmission.grade !== null && (
                  <p className="text-xs text-muted-foreground italic">
                    ℹ️ Bu ödeve öğretmeniniz tarafından not verildiği için teslim üzerinde değişiklik yapılamaz veya geri çekilemez.
                  </p>
                )}

                {isOverdue && mySubmission.grade === null && (
                  <p className="text-xs text-amber-600 dark:text-amber-400 font-semibold">
                    ⏳ Son teslim tarihi geçtiği için tesliminiz kilitlenmiştir. Öğretmeninizin notlandırması bekleniyor.
                  </p>
                )}
              </div>
            )}
          </CardBody>
        </Card>
      )}

      {/* ========================================================================= */}
      {/* ÖĞRETMEN GÖRÜNÜMÜ: TÜM TESLİMLER VE TESLİM ETMEYEN ÖĞRENCİLER LİSTESİ     */}
      {/* ========================================================================= */}
      {isTeacherOrAdmin && (
        <Card className="border-2 border-secondary/40">
          <CardHeader className="border-b border-border pb-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="text-xl font-black text-foreground flex items-center gap-2">
                  <FileCheck className="w-6 h-6 text-secondary" /> Öğrenci Teslim & Değerlendirme Takibi
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Ödevin tüm teslimlerini inceleyin, maksimum {assignment.maxGrade} puan üzerinden notlandırın.
                </p>
              </div>

              {/* Sekmeler: Teslim Edenler / Teslim Etmeyenler */}
              <div className="flex items-center gap-1 bg-muted/50 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setActiveTeacherTab("submitted")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    activeTeacherTab === "submitted"
                      ? "bg-card text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Teslim Edenler ({assignment.submissions?.length || 0})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTeacherTab("unsubmitted")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    activeTeacherTab === "unsubmitted"
                      ? "bg-card text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Teslim Etmeyenler ({assignment.unsubmittedStudents?.length || 0})
                </button>
              </div>
            </div>
          </CardHeader>

          <CardBody className="p-6">
            {/* SEKMELER 1: TESLİM EDEN ÖĞRENCİLER */}
            {activeTeacherTab === "submitted" && (
              <div className="space-y-4">
                {assignment.submissions?.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground text-sm">
                    Henüz hiçbir öğrenci bu ödev için teslim yapmamış.
                  </div>
                ) : (
                  assignment.submissions.map((sub: any) => (
                    <Card key={sub.id} className="border border-border/80">
                      <CardBody className="p-5 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-secondary text-secondary-foreground font-bold flex items-center justify-center">
                              {sub.student?.name?.[0]?.toUpperCase()}
                            </div>
                            <div>
                              <h4 className="font-bold text-foreground text-base">
                                {sub.student?.name}
                              </h4>
                              <p className="text-xs text-muted-foreground">
                                {sub.student?.email} • {new Date(sub.submittedAt).toLocaleDateString("tr-TR", {
                                  day: "numeric",
                                  month: "long",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            {sub.grade !== null && sub.grade !== undefined ? (
                              <Badge variant="success" className="text-sm font-bold">
                                Not: {sub.grade} / {assignment.maxGrade} 🌟
                              </Badge>
                            ) : (
                              <Badge variant="warning" className="text-xs">
                                Puanlanmadı
                              </Badge>
                            )}

                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => handleOpenGradeModal(sub)}
                              className="font-bold shadow-sm"
                            >
                              <Award className="w-4 h-4 mr-1" /> Not Ver / Düzenle
                            </Button>
                          </div>
                        </div>

                        <div>
                          <span className="text-xs font-bold text-muted-foreground uppercase block mb-1.5">
                            ÖĞRENCİNİN TESLİMİ:
                          </span>
                          <div className="p-4 rounded-xl bg-muted/20 border border-border">
                            <RichTextViewer content={sub.content} />
                          </div>
                        </div>

                        {sub.feedback && (
                          <div className="space-y-1">
                            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase flex items-center gap-1">
                              <MessageSquare className="w-3.5 h-3.5" /> VERİLEN GERİ BİLDİRİM:
                            </span>
                            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-sm">
                              <RichTextViewer content={sub.feedback} />
                            </div>
                          </div>
                        )}
                      </CardBody>
                    </Card>
                  ))
                )}
              </div>
            )}

            {/* SEKMELER 2: TESLİM ETMEYEN ÖĞRENCİLER LİSTESİ */}
            {activeTeacherTab === "unsubmitted" && (
              <div className="space-y-3">
                {assignment.unsubmittedStudents?.length === 0 ? (
                  <div className="text-center py-12 text-emerald-600 font-bold text-sm">
                    🎉 Tebrikler! Derse kayıtlı tüm öğrenciler ödevini teslim etmiş!
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                    {assignment.unsubmittedStudents?.map((student: any) => (
                      <div
                        key={student.id}
                        className="p-4 rounded-xl bg-muted/30 border border-border flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 rounded-full bg-amber-500/15 text-amber-600 font-bold flex items-center justify-center shrink-0">
                            {student.name?.[0]?.toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-foreground truncate">
                              {student.name}
                            </p>
                            <p className="text-xs text-muted-foreground truncate">
                              {student.email}
                            </p>
                          </div>
                        </div>

                        <Badge variant="danger" className="text-[11px] shrink-0 font-semibold">
                          <UserX className="w-3 h-3 mr-1 inline" /> Teslim Yok
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </CardBody>
        </Card>
      )}

      {/* MODAL 1: ÖĞRETMEN NOT VERME & GERİ BİLDİRİM (RichTextEditor) */}
      <Modal
        isOpen={gradingModalOpen}
        onClose={() => setGradingModalOpen(false)}
        title="Ödevi Puanla ve Geri Bildirim Yaz"
      >
        <form onSubmit={handleSaveGrade} className="space-y-4">
          {gradeError && (
            <div className="p-3 rounded-xl bg-destructive/15 text-destructive text-sm font-semibold">
              ⚠️ {gradeError}
            </div>
          )}

          <div className="p-3 rounded-xl bg-muted/40 text-sm">
            <strong>Öğrenci:</strong> {selectedSubmission?.student?.name}
          </div>

          <Input
            label={`Not (0 ile maksimum ${assignment.maxGrade} puan arasında)`}
            type="number"
            min="0"
            max={assignment.maxGrade}
            required
            placeholder={`Örn: ${assignment.maxGrade}`}
            value={gradeInput}
            onChange={(e) => setGradeInput(e.target.value)}
          />

          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5 flex items-center gap-1.5">
              <MessageSquare className="w-4 h-4 text-primary" />
              Öğretmen Geri Bildirimi (Zengin Metin Editörü)
            </label>
            <RichTextEditor
              content={feedbackInput}
              onChange={setFeedbackInput}
              placeholder="Öğrencinin çalışmasını değerlendirin, robotik ipuçları ve motive edici geri bildirimler yazın..."
            />
          </div>

          <div className="flex justify-end gap-2 pt-3">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setGradingModalOpen(false)}
            >
              İptal
            </Button>
            <Button type="submit" loading={grading} className="font-bold">
              Notu ve Geri Bildirimi Kaydet
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL 2: ÖĞRETMEN ÖDEVİ DÜZENLE (CRUD) */}
      <Modal
        isOpen={editAssignmentModalOpen}
        onClose={() => setEditAssignmentModalOpen(false)}
        title="Ödevi Düzenle"
      >
        <form onSubmit={handleSaveAssignmentEdit} className="space-y-4">
          {assignmentEditError && (
            <div className="p-3 rounded-xl bg-destructive/15 text-destructive text-sm font-semibold">
              ⚠️ {assignmentEditError}
            </div>
          )}

          <Input
            label="Ödev Başlığı"
            required
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Son Teslim Tarihi"
              type="date"
              value={editDueDate}
              onChange={(e) => setEditDueDate(e.target.value)}
            />

            <Input
              label="Maksimum Puan"
              type="number"
              min="1"
              max="1000"
              required
              value={editMaxGrade}
              onChange={(e) => setEditMaxGrade(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">
              Ödev Açıklaması (Zengin Metin Editörü)
            </label>
            <RichTextEditor
              content={editDescription}
              onChange={setEditDescription}
            />
          </div>

          <div className="flex justify-end gap-2 pt-3">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setEditAssignmentModalOpen(false)}
            >
              İptal
            </Button>
            <Button type="submit" loading={savingAssignmentEdit} className="font-bold">
              Değişiklikleri Kaydet
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
