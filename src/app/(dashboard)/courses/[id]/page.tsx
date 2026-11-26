"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Modal } from "@/components/ui/Modal";
import { RichTextViewer } from "@/components/editor/RichTextViewer";
import { RichTextEditor } from "@/components/editor/RichTextEditor";
import {
  BookOpen,
  ArrowLeft,
  PlusCircle,
  ClipboardList,
  Bell,
  Trash2,
  Edit,
  CheckCircle2,
  Clock,
  XCircle,
  Calendar,
  Sparkles,
  Lock,
  Users,
  UserCheck,
  UserX,
  UserPlus,
  LogOut,
} from "lucide-react";

export default function CourseDetailPage() {
  const params = useParams();
  const router = useRouter();
  const courseId = params.id as string;
  const { data: session } = useSession();
  const role = session?.user?.role;

  const [course, setCourse] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Modallar
  const [lessonModalOpen, setLessonModalOpen] = useState(false);
  const [newLessonTitle, setNewLessonTitle] = useState("");
  const [newLessonContent, setNewLessonContent] = useState("");
  const [newLessonOrder, setNewLessonOrder] = useState("1");
  const [savingLesson, setSavingLesson] = useState(false);

  const [announcementModalOpen, setAnnouncementModalOpen] = useState(false);
  const [announcementTitle, setAnnouncementTitle] = useState("");
  const [announcementContent, setAnnouncementContent] = useState("");
  const [savingAnnouncement, setSavingAnnouncement] = useState(false);

  const [assignmentModalOpen, setAssignmentModalOpen] = useState(false);
  const [assignmentTitle, setAssignmentTitle] = useState("");
  const [assignmentDescription, setAssignmentDescription] = useState("");
  const [assignmentDueDate, setAssignmentDueDate] = useState("");
  const [assignmentMaxGrade, setAssignmentMaxGrade] = useState("100");
  const [savingAssignment, setSavingAssignment] = useState(false);

  // Doğrudan öğrenci ekleme modalı (Öğretmen için)
  const [directAddModalOpen, setDirectAddModalOpen] = useState(false);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [addingDirect, setAddingDirect] = useState(false);

  const [modalError, setModalError] = useState("");

  const loadCourse = async () => {
    try {
      const res = await fetch(`/api/courses/${courseId}`);
      if (!res.ok) {
        if (res.status === 403 || res.status === 404) {
          router.push("/courses");
        }
        return;
      }
      const data = await res.json();
      setCourse(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (courseId) {
      loadCourse();
    }
  }, [courseId]);

  // Öğrenci: Katılma İsteği Gönder
  const handleSendEnrollRequest = async () => {
    setActionLoading(true);
    setFeedbackMsg(null);
    try {
      const res = await fetch(`/api/courses/${courseId}/enroll`, {
        method: "POST",
      });
      const data = await res.json();
      if (res.ok) {
        setFeedbackMsg({ type: "success", text: data.message });
        await loadCourse();
      } else {
        setFeedbackMsg({ type: "error", text: data.error || "İstek gönderilemedi." });
      }
    } catch (err) {
      setFeedbackMsg({ type: "error", text: "Bağlantı hatası oluştu." });
    } finally {
      setActionLoading(false);
    }
  };

  // Öğrenci: Bekleyen İsteği Geri Çek veya Dersten Ayrıl
  const handleCancelOrLeave = async (actionName: string) => {
    if (!window.confirm(`${actionName} istediğinize emin misiniz?`)) {
      return;
    }

    setActionLoading(true);
    setFeedbackMsg(null);
    try {
      const res = await fetch(`/api/courses/${courseId}/enroll`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (res.ok) {
        setFeedbackMsg({ type: "success", text: data.message });
        await loadCourse();
      } else {
        setFeedbackMsg({ type: "error", text: data.error || "İşlem başarısız." });
      }
    } catch (err) {
      setFeedbackMsg({ type: "error", text: "Bağlantı hatası oluştu." });
    } finally {
      setActionLoading(false);
    }
  };

  // Öğretmen: Katılım İsteğini Onayla veya Reddet
  const handleReviewRequest = async (userId: string, action: "APPROVE" | "REJECT") => {
    try {
      const res = await fetch(`/api/courses/${courseId}/enroll`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, action }),
      });
      const data = await res.json();
      if (res.ok) {
        setFeedbackMsg({ type: "success", text: data.message });
        await loadCourse();
      } else {
        setFeedbackMsg({ type: "error", text: data.error || "İşlem yapılamadı." });
      }
    } catch (err) {
      setFeedbackMsg({ type: "error", text: "Bağlantı hatası" });
    }
  };

  // Öğretmen: Öğrenciyi Dersten Çıkar
  const handleRemoveStudent = async (userId: string, userName: string) => {
    if (!window.confirm(`${userName} isimli öğrenciyi dersten çıkarmak istediğinize emin misiniz?`)) {
      return;
    }

    try {
      const res = await fetch(`/api/courses/${courseId}/enroll?userId=${userId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (res.ok) {
        setFeedbackMsg({ type: "success", text: data.message });
        await loadCourse();
      } else {
        setFeedbackMsg({ type: "error", text: data.error || "Öğrenci çıkarılamadı." });
      }
    } catch (err) {
      setFeedbackMsg({ type: "error", text: "Bağlantı hatası" });
    }
  };

  // Öğretmen: Doğrudan Öğrenci Ekleme Modalını Aç
  const handleOpenDirectAdd = async () => {
    setDirectAddModalOpen(true);
    setModalError("");
    try {
      const res = await fetch("/api/users");
      if (res.ok) {
        const users = await res.json();
        // Sadece öğrenci rolündeki kullanıcıları filtrele
        const students = users.filter((u: any) => u.role === "STUDENT");
        setAllUsers(students);
        if (students.length > 0) setSelectedStudentId(students[0].id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Öğretmen: Doğrudan Öğrenci Ekle Gönder
  const handleDirectAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentId) return;

    setAddingDirect(true);
    setModalError("");

    try {
      const res = await fetch(`/api/courses/${courseId}/enroll/direct`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: selectedStudentId }),
      });
      const data = await res.json();
      if (res.ok) {
        setDirectAddModalOpen(false);
        setFeedbackMsg({ type: "success", text: data.message });
        await loadCourse();
      } else {
        setModalError(data.error || "Öğrenci eklenemedi.");
      }
    } catch (err) {
      setModalError("Bağlantı hatası oluştu.");
    } finally {
      setAddingDirect(false);
    }
  };

  // Ders Sil (Yalnızca Dersi Oluşturan Öğretmen / Admin)
  const handleDeleteCourse = async () => {
    if (!window.confirm("Bu dersi ve bağlı tüm içerikleri silmek istediğinize emin misiniz? Yalnızca dersi oluşturan öğretmen bu işlemi yapabilir!")) {
      return;
    }

    try {
      const res = await fetch(`/api/courses/${courseId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        router.push("/courses");
      } else {
        const data = await res.json();
        alert(data.error || "Ders silinemedi.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Modal Submit Handlers
  const handleCreateLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError("");
    setSavingLesson(true);

    try {
      const res = await fetch(`/api/courses/${courseId}/lessons`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newLessonTitle.trim(),
          content: newLessonContent,
          order: parseInt(newLessonOrder, 10) || 1,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setModalError(data.error || "Konu kaydedilemedi");
      } else {
        setLessonModalOpen(false);
        setNewLessonTitle("");
        setNewLessonContent("");
        await loadCourse();
      }
    } catch (err) {
      setModalError("Bağlantı hatası oluştu.");
    } finally {
      setSavingLesson(false);
    }
  };

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError("");
    setSavingAnnouncement(true);

    try {
      const res = await fetch(`/api/announcements`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: announcementTitle.trim(),
          content: announcementContent,
          courseId,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setModalError(data.error || "Duyuru paylaşılamadı");
      } else {
        setAnnouncementModalOpen(false);
        setAnnouncementTitle("");
        setAnnouncementContent("");
        await loadCourse();
      }
    } catch (err) {
      setModalError("Bağlantı hatası");
    } finally {
      setSavingAnnouncement(false);
    }
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError("");
    setSavingAssignment(true);

    try {
      const res = await fetch(`/api/assignments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: assignmentTitle.trim(),
          description: assignmentDescription,
          dueDate: assignmentDueDate || undefined,
          maxGrade: parseInt(assignmentMaxGrade, 10) || 100,
          courseId,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setModalError(data.error || "Ödev kaydedilemedi");
      } else {
        setAssignmentModalOpen(false);
        setAssignmentTitle("");
        setAssignmentDescription("");
        setAssignmentDueDate("");
        setAssignmentMaxGrade("100");
        await loadCourse();
      }
    } catch (err) {
      setModalError("Bağlantı hatası");
    } finally {
      setSavingAssignment(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <p className="text-muted-foreground animate-pulse">Atölye yükleniyor...</p>
      </div>
    );
  }

  if (!course) return null;

  const isTeacherOrAdmin = course.isTeacherOrAdmin;
  const isOwner = course.isOwner;
  const enrollmentStatus = course.myEnrollmentStatus; // "APPROVED" | "PENDING" | "REJECTED" | null
  const canAccessContent = course.canAccessContent;

  const pendingEnrollments = (course.enrollments || []).filter((e: any) => e.status === "PENDING");
  const approvedEnrollments = (course.enrollments || []).filter((e: any) => e.status === "APPROVED");

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      {/* Üst Navigasyon & Aksiyonlar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <Link
          href="/courses"
          className="inline-flex items-center gap-2 text-sm font-bold text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Tüm Derslere Dön
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {/* Öğrenci Kayıt Butonları */}
          {role === "STUDENT" && (
            <>
              {enrollmentStatus === null && (
                <Button
                  onClick={handleSendEnrollRequest}
                  loading={actionLoading}
                  variant="primary"
                  className="font-bold shadow-md shadow-primary/20"
                >
                  🎯 Derse Katılma İsteği Gönder
                </Button>
              )}

              {enrollmentStatus === "PENDING" && (
                <div className="flex items-center gap-2">
                  <Badge variant="warning" className="py-1.5 px-3 text-xs font-bold">
                    <Clock className="w-4 h-4 mr-1 inline" /> İsteğiniz Onay Bekliyor
                  </Badge>
                  <Button
                    onClick={() => handleCancelOrLeave("İsteği geri çekmek")}
                    loading={actionLoading}
                    variant="ghost"
                    size="sm"
                    className="font-bold text-destructive hover:bg-destructive/10"
                  >
                    İsteği Geri Çek
                  </Button>
                </div>
              )}

              {enrollmentStatus === "APPROVED" && (
                <div className="flex items-center gap-2">
                  <Badge variant="success" className="py-1.5 px-3 text-xs font-bold">
                    <CheckCircle2 className="w-4 h-4 mr-1 inline" /> Derse Kayıtlısınız
                  </Badge>
                  <Button
                    onClick={() => handleCancelOrLeave("Dersten ayrılmak")}
                    loading={actionLoading}
                    variant="ghost"
                    size="sm"
                    className="font-bold text-destructive hover:bg-destructive/10"
                  >
                    <LogOut className="w-4 h-4 mr-1" /> Dersten Ayrıl
                  </Button>
                </div>
              )}

              {enrollmentStatus === "REJECTED" && (
                <div className="flex items-center gap-2">
                  <Badge variant="danger" className="py-1.5 px-3 text-xs font-bold">
                    <XCircle className="w-4 h-4 mr-1 inline" /> İsteğiniz Reddedildi
                  </Badge>
                  <Button
                    onClick={handleSendEnrollRequest}
                    loading={actionLoading}
                    variant="primary"
                    size="sm"
                    className="font-bold"
                  >
                    Tekrar İstek Gönder
                  </Button>
                </div>
              )}
            </>
          )}

          {/* Dersi Oluşturan Öğretmen / Admin Butonları */}
          {(isOwner || role === "ADMIN") && (
            <>
              <Link href={`/courses/${courseId}/edit`}>
                <Button variant="secondary" size="sm" className="font-bold">
                  <Edit className="w-4 h-4 mr-1" /> Dersi Düzenle
                </Button>
              </Link>
              <Button
                variant="danger"
                size="sm"
                onClick={handleDeleteCourse}
                className="font-bold"
              >
                <Trash2 className="w-4 h-4 mr-1" /> Dersi Sil
              </Button>
            </>
          )}
        </div>
      </div>

      {feedbackMsg && (
        <div
          className={`p-4 rounded-2xl flex items-center gap-3 text-sm font-semibold animate-in fade-in ${
            feedbackMsg.type === "success"
              ? "bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400"
              : "bg-destructive/15 border border-destructive/30 text-destructive"
          }`}
        >
          <span>{feedbackMsg.text}</span>
        </div>
      )}

      {/* Ders Başlık & Kısa Açıklama Kartı (Herkes Görebilir) */}
      <Card className="border-2 border-border/80">
        <CardBody className="p-6 md:p-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Badge variant={course.published ? "success" : "warning"}>
                {course.published ? "Yayında" : "Taslak"}
              </Badge>
              <span className="text-xs text-muted-foreground font-semibold">
                Oluşturulma: {new Date(course.createdAt).toLocaleDateString("tr-TR")}
              </span>
            </div>

            <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
              <span>👨‍🏫 Eğitmen:</span>
              <span className="text-foreground font-bold">{course.teacher?.name}</span>
            </div>
          </div>

          <h1 className="text-3xl md:text-4xl font-black text-foreground">
            {course.title}
          </h1>

          {/* Kısa Açıklama - Herkese Açık */}
          <div className="bg-muted/30 p-5 rounded-2xl border border-border/50">
            <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-primary" /> Ders Hakkında (Kısa Açıklama)
            </h3>
            <p className="text-base text-foreground leading-relaxed">
              {course.shortDescription || "Bu ders için henüz bir açıklama girilmemiş."}
            </p>
          </div>
        </CardBody>
      </Card>

      {/* ÖĞRETMEN YÖNETİM PANELİ: KATILIM İSTEKLERİ & ÖĞRENCİ YÖNETİMİ */}
      {isTeacherOrAdmin && (
        <Card className="border-2 border-primary/40 bg-card">
          <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-border pb-4">
            <div className="flex items-center gap-2">
              <Users className="w-6 h-6 text-primary" />
              <h2 className="text-xl font-black text-foreground">
                Derse Kayıt & Öğrenci Yönetimi
              </h2>
            </div>
            <Button
              size="sm"
              variant="secondary"
              onClick={handleOpenDirectAdd}
              className="font-bold shadow-sm"
            >
              <UserPlus className="w-4 h-4 mr-1.5" /> Doğrudan Öğrenci Ekle
            </Button>
          </CardHeader>

          <CardBody className="p-6 space-y-6">
            {/* 1. Bekleyen Katılım İstekleri */}
            <div>
              <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-500" />
                Onay Bekleyen İstekler ({pendingEnrollments.length})
              </h3>
              {pendingEnrollments.length === 0 ? (
                <p className="text-xs text-muted-foreground italic bg-muted/20 p-3 rounded-xl">
                  Bekleyen katılım isteği bulunmuyor.
                </p>
              ) : (
                <div className="space-y-2">
                  {pendingEnrollments.map((enr: any) => (
                    <div
                      key={enr.id}
                      className="flex items-center justify-between p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20"
                    >
                      <div>
                        <p className="text-sm font-bold text-foreground">
                          {enr.user?.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {enr.user?.email} • {new Date(enr.enrolledAt).toLocaleDateString("tr-TR")}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => handleReviewRequest(enr.userId, "APPROVE")}
                          className="font-bold text-xs py-1 px-3"
                        >
                          <UserCheck className="w-3.5 h-3.5 mr-1" /> Onayla
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleReviewRequest(enr.userId, "REJECT")}
                          className="font-bold text-xs py-1 px-3 text-destructive hover:bg-destructive/10"
                        >
                          <UserX className="w-3.5 h-3.5 mr-1" /> Reddet
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 2. Kayıtlı Öğrenciler */}
            <div>
              <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                Derse Kayıtlı Öğrenciler ({approvedEnrollments.length})
              </h3>
              {approvedEnrollments.length === 0 ? (
                <p className="text-xs text-muted-foreground italic bg-muted/20 p-3 rounded-xl">
                  Derse kayıtlı öğrenci henüz yok.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {approvedEnrollments.map((enr: any) => (
                    <div
                      key={enr.id}
                      className="flex items-center justify-between p-3 rounded-xl bg-muted/40 border border-border"
                    >
                      <div className="min-w-0 pr-2">
                        <p className="text-sm font-bold text-foreground truncate">
                          {enr.user?.name}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          {enr.user?.email}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleRemoveStudent(enr.userId, enr.user?.name)}
                        className="text-destructive hover:bg-destructive/10 p-1.5 h-auto rounded-lg shrink-0"
                        title="Dersten Çıkar"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardBody>
        </Card>
      )}

      {/* DERS İÇERİĞİ ALANI (Yetkilendirme Kontrolü) */}
      {!canAccessContent ? (
        /* KİLİTLİ ALAN: Kayıtlı olmayan öğrenci için uyarı kartı */
        <Card className="border-2 border-dashed border-amber-500/40 bg-amber-500/5 text-center p-8 md:p-12">
          <CardBody className="flex flex-col items-center max-w-lg mx-auto space-y-4">
            <div className="w-16 h-16 rounded-3xl bg-amber-500/15 text-amber-600 flex items-center justify-center text-3xl">
              <Lock className="w-8 h-8" />
            </div>
            <h3 className="text-2xl font-black text-foreground">
              Ders İçeriği Kilitli
            </h3>
            <p className="text-muted-foreground text-sm leading-relaxed">
              Bu dersin zengin metin içeriğine, konu anlatımlarına ve atölye görevlerine{" "}
              <strong>yalnızca dersin öğretmeni ve kayıtlı öğrenciler</strong> erişebilir.
            </p>
            {enrollmentStatus === "PENDING" ? (
              <Badge variant="warning" className="text-sm py-1.5 px-4 font-bold">
                ⏳ Katılım isteğiniz öğretmen onayında bekliyor.
              </Badge>
            ) : (
              <Button
                onClick={handleSendEnrollRequest}
                loading={actionLoading}
                className="font-bold px-6 shadow-md shadow-primary/20"
              >
                🎯 Hemen Katılma İsteği Gönder
              </Button>
            )}
          </CardBody>
        </Card>
      ) : (
        /* AÇIK ALAN: Zengin Ders İçeriği, Konular, Ödevler ve Duyurular */
        <div className="space-y-8 animate-in fade-in">
          {/* Zengin Ders İçeriği (Rich Text Editor ile Girilen İçerik) */}
          {course.content && (
            <Card className="border-2 border-border/80">
              <CardHeader className="border-b border-border pb-4">
                <h2 className="text-xl font-black text-foreground flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-primary" /> Ders İçeriği & Müfredat
                </h2>
              </CardHeader>
              <CardBody className="p-6 md:p-8">
                <RichTextViewer content={course.content} className="text-base leading-relaxed" />
              </CardBody>
            </Card>
          )}

          {/* Konular, Ödevler ve Duyurular Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Konular (Lessons) */}
            <div className="lg:col-span-2 space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-black text-foreground flex items-center gap-2">
                    <BookOpen className="w-6 h-6 text-primary" /> Ders Konuları & Bölümler
                  </h2>
                  {isTeacherOrAdmin && (
                    <Button
                      size="sm"
                      onClick={() => setLessonModalOpen(true)}
                      className="font-bold shadow-sm"
                    >
                      <PlusCircle className="w-4 h-4 mr-1" /> Yeni Konu Ekle
                    </Button>
                  )}
                </div>

                {course.lessons?.length === 0 ? (
                  <Card className="p-8 text-center text-muted-foreground">
                    <p>Henüz bu derse bir konu eklenmemiş.</p>
                  </Card>
                ) : (
                  <div className="space-y-3">
                    {course.lessons?.map((lesson: any, index: number) => (
                      <Card
                        key={lesson.id}
                        className="hover:border-primary/50 transition-colors"
                      >
                        <CardBody className="p-4 flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary font-black flex items-center justify-center text-sm shrink-0">
                              {lesson.order || index + 1}
                            </div>
                            <h4 className="font-bold text-foreground text-base">
                              {lesson.title}
                            </h4>
                          </div>

                          <Link href={`/courses/${courseId}/lessons/${lesson.id}`}>
                            <Button size="sm" variant="secondary" className="font-bold">
                              Konuyu Oku →
                            </Button>
                          </Link>
                        </CardBody>
                      </Card>
                    ))}
                  </div>
                )}
              </div>

              {/* Ödevler (Assignments) */}
              <div className="space-y-4 pt-4 border-t border-border">
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-black text-foreground flex items-center gap-2">
                    <ClipboardList className="w-6 h-6 text-purple-500" /> Atölye Görevleri & Ödevler
                  </h2>
                  {isTeacherOrAdmin && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => setAssignmentModalOpen(true)}
                      className="font-bold shadow-sm"
                    >
                      <PlusCircle className="w-4 h-4 mr-1" /> Ödev Ata
                    </Button>
                  )}
                </div>

                {course.assignments?.length === 0 ? (
                  <Card className="p-8 text-center text-muted-foreground">
                    <p>Henüz bu derse ait bir ödev veya görev bulunmuyor.</p>
                  </Card>
                ) : (
                  <div className="space-y-3">
                    {course.assignments?.map((assignment: any) => (
                      <Card
                        key={assignment.id}
                        className="hover:border-secondary/50 transition-colors"
                      >
                        <CardBody className="p-4 flex items-center justify-between">
                          <div className="space-y-1">
                            <h4 className="font-bold text-foreground text-base">
                              {assignment.title}
                            </h4>
                            {assignment.dueDate && (
                              <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-semibold">
                                <Calendar className="w-3.5 h-3.5" />
                                <span>
                                  Son Teslim:{" "}
                                  {new Date(assignment.dueDate).toLocaleDateString("tr-TR")}
                                </span>
                              </div>
                            )}
                          </div>

                          <Link href={`/assignments/${assignment.id}`}>
                            <Button size="sm" variant="ghost" className="font-bold">
                              Ödevi Aç →
                            </Button>
                          </Link>
                        </CardBody>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Sağ Sütun: Duyurular */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-black text-foreground flex items-center gap-2">
                  <Bell className="w-5 h-5 text-secondary" /> Duyurular
                </h2>
                {isTeacherOrAdmin && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setAnnouncementModalOpen(true)}
                    className="text-primary font-bold text-xs"
                  >
                    + Paylaş
                  </Button>
                )}
              </div>

              {course.announcements?.length === 0 ? (
                <Card className="p-6 text-center text-muted-foreground text-sm">
                  <p>Henüz ders duyurusu yapılmamış.</p>
                </Card>
              ) : (
                <div className="space-y-3">
                  {course.announcements?.map((ann: any) => (
                    <Card key={ann.id} className="bg-muted/20">
                      <CardBody className="p-4 space-y-2">
                        <div className="flex items-center justify-between">
                          <h4 className="font-bold text-sm text-foreground">
                            {ann.title}
                          </h4>
                          <span className="text-[11px] text-muted-foreground">
                            {new Date(ann.createdAt).toLocaleDateString("tr-TR")}
                          </span>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          <RichTextViewer content={ann.content} />
                        </div>
                      </CardBody>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Doğrudan Öğrenci Ekle */}
      <Modal
        isOpen={directAddModalOpen}
        onClose={() => setDirectAddModalOpen(false)}
        title="Derse Doğrudan Öğrenci Ekle"
      >
        <form onSubmit={handleDirectAddSubmit} className="space-y-4">
          {modalError && (
            <div className="p-3 rounded-xl bg-destructive/15 text-destructive text-sm font-semibold">
              ⚠️ {modalError}
            </div>
          )}

          <p className="text-sm text-muted-foreground">
            Aşağıdaki listeden öğrenciyi seçerek katılma isteği beklemeden derse doğrudan kaydedebilirsiniz.
          </p>

          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">
              Öğrenci Seçin
            </label>
            <select
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="w-full px-4 py-2.5 text-base bg-card text-card-foreground border-2 border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
            >
              {allUsers.map((u: any) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.email})
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-3">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setDirectAddModalOpen(false)}
            >
              İptal
            </Button>
            <Button type="submit" loading={addingDirect} className="font-bold">
              Derse Kaydet
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Yeni Konu Ekle */}
      <Modal
        isOpen={lessonModalOpen}
        onClose={() => setLessonModalOpen(false)}
        title="Yeni Ders Konusu Ekle"
      >
        <form onSubmit={handleCreateLesson} className="space-y-4">
          {modalError && (
            <div className="p-3 rounded-xl bg-destructive/15 text-destructive text-sm font-semibold">
              ⚠️ {modalError}
            </div>
          )}
          <Input
            label="Konu Başlığı"
            required
            placeholder="Örn: 1. Hafta - Robotun Hareket Mekanizması"
            value={newLessonTitle}
            onChange={(e) => setNewLessonTitle(e.target.value)}
          />

          <Input
            label="Sıra Numarası"
            type="number"
            min="1"
            value={newLessonOrder}
            onChange={(e) => setNewLessonOrder(e.target.value)}
          />

          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">
              Konu Anlatımı ve İçerik (Biçimli Metin Editörü)
            </label>
            <RichTextEditor
              content={newLessonContent}
              onChange={setNewLessonContent}
              placeholder="Konu içeriğini, robotik ipuçlarını ve açıklamaları yazın..."
            />
          </div>

          <div className="flex justify-end gap-2 pt-3">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setLessonModalOpen(false)}
            >
              İptal
            </Button>
            <Button type="submit" loading={savingLesson}>
              Konuyu Kaydet
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Yeni Duyuru Ekle */}
      <Modal
        isOpen={announcementModalOpen}
        onClose={() => setAnnouncementModalOpen(false)}
        title="Ders İçin Duyuru Paylaş"
      >
        <form onSubmit={handleCreateAnnouncement} className="space-y-4">
          {modalError && (
            <div className="p-3 rounded-xl bg-destructive/15 text-destructive text-sm font-semibold">
              ⚠️ {modalError}
            </div>
          )}
          <Input
            label="Duyuru Başlığı"
            required
            placeholder="Örn: Canlı Atölye Saati Değişikliği"
            value={announcementTitle}
            onChange={(e) => setAnnouncementTitle(e.target.value)}
          />

          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">
              Duyuru Metni (Biçimli Metin Editörü)
            </label>
            <RichTextEditor
              content={announcementContent}
              onChange={setAnnouncementContent}
              placeholder="Öğrencilerle paylaşmak istediğiniz mesaj..."
            />
          </div>

          <div className="flex justify-end gap-2 pt-3">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setAnnouncementModalOpen(false)}
            >
              İptal
            </Button>
            <Button type="submit" loading={savingAnnouncement}>
              Duyuruyu Yayınla
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Yeni Ödev Ekle */}
      <Modal
        isOpen={assignmentModalOpen}
        onClose={() => setAssignmentModalOpen(false)}
        title="Yeni Ödev / Görev Ata"
      >
        <form onSubmit={handleCreateAssignment} className="space-y-4">
          {modalError && (
            <div className="p-3 rounded-xl bg-destructive/15 text-destructive text-sm font-semibold">
              ⚠️ {modalError}
            </div>
          )}
          <Input
            label="Ödev Başlığı"
            required
            placeholder="Örn: Engelden Kaçan Robot Tasarımı"
            value={assignmentTitle}
            onChange={(e) => setAssignmentTitle(e.target.value)}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Son Teslim Tarihi (İsteğe bağlı)"
              type="date"
              value={assignmentDueDate}
              onChange={(e) => setAssignmentDueDate(e.target.value)}
            />

            <Input
              label="Maksimum Puan"
              type="number"
              min="1"
              max="1000"
              required
              value={assignmentMaxGrade}
              onChange={(e) => setAssignmentMaxGrade(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">
              Ödev Açıklaması ve Yönergeler (Biçimli Metin Editörü)
            </label>
            <RichTextEditor
              content={assignmentDescription}
              onChange={setAssignmentDescription}
              placeholder="Öğrencilerden beklenen adımları ve kodlama hedeflerini belirtin..."
            />
          </div>

          <div className="flex justify-end gap-2 pt-3">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setAssignmentModalOpen(false)}
            >
              İptal
            </Button>
            <Button type="submit" loading={savingAssignment}>
              Ödevi Kaydet
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
