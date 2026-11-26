"use client";

import React, { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { RichTextViewer } from "@/components/editor/RichTextViewer";
import { RichTextEditor } from "@/components/editor/RichTextEditor";
import { Bell, Calendar, User, BookOpen, Trash2, Edit } from "lucide-react";

export default function AnnouncementsPage() {
  const { data: session } = useSession();
  const role = session?.user?.role;
  const userId = session?.user?.id;

  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Düzenleme Modalı
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingId, setEditingId] = useState("");
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState("");

  const loadAnnouncements = async () => {
    try {
      const res = await fetch("/api/announcements");
      if (res.ok) {
        const data = await res.json();
        setAnnouncements(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnnouncements();
  }, []);

  const handleOpenEdit = (ann: any) => {
    setEditingId(ann.id);
    setEditTitle(ann.title);
    setEditContent(ann.content || "");
    setEditError("");
    setEditModalOpen(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditError("");
    setSavingEdit(true);

    try {
      const res = await fetch(`/api/announcements/${editingId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editTitle.trim(),
          content: editContent,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setEditError(data.error || "Duyuru güncellenemedi.");
      } else {
        setEditModalOpen(false);
        await loadAnnouncements();
      }
    } catch (err) {
      setEditError("Bağlantı hatası oluştu.");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Bu duyuruyu silmek istediğinizden emin misiniz?")) {
      return;
    }

    try {
      const res = await fetch(`/api/announcements/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        await loadAnnouncements();
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-3xl font-black text-foreground flex items-center gap-2">
          <Bell className="w-8 h-8 text-secondary" /> Duyurular & Bilgilendirmeler
        </h1>
        <p className="text-muted-foreground text-sm mt-1">
          {role === "STUDENT"
            ? "Kayıtlı olduğunuz atölyelerdeki en son duyuruları buradan takip edebilirsiniz."
            : "Paylaştığınız tüm ders duyurularını buradan görüntüleyebilir ve yönetebilirsiniz."}
        </p>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-32 rounded-2xl bg-card border border-border animate-pulse"
            />
          ))}
        </div>
      ) : announcements.length === 0 ? (
        <Card className="text-center py-16">
          <CardBody className="flex flex-col items-center">
            <div className="w-20 h-20 rounded-3xl bg-secondary/15 flex items-center justify-center text-4xl mb-4 text-secondary">
              📢
            </div>
            <h3 className="text-xl font-bold text-foreground mb-1">
              Henüz bir duyuru bulunmuyor!
            </h3>
            <p className="text-muted-foreground text-sm max-w-sm">
              Eğitmenleriniz yeni bir duyuru paylaştığında burada görüntülenecektir.
            </p>
          </CardBody>
        </Card>
      ) : (
        <div className="space-y-4">
          {announcements.map((ann) => {
            const canManage =
              ann.authorId === userId || role === "ADMIN";

            return (
              <Card key={ann.id} className="border-2 border-border/80">
                <CardBody className="p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Link
                        href={`/courses/${ann.courseId}`}
                        className="text-xs font-bold text-primary bg-primary/10 hover:bg-primary/20 px-2.5 py-1 rounded-full flex items-center gap-1 transition-colors"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        {ann.course?.title}
                      </Link>

                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>
                          {new Date(ann.createdAt).toLocaleDateString("tr-TR", {
                            day: "numeric",
                            month: "long",
                            year: "numeric",
                          })}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
                        <User className="w-3.5 h-3.5" />
                        {ann.author?.name}
                      </span>

                      {canManage && (
                        <div className="flex items-center gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleOpenEdit(ann)}
                            className="text-primary hover:bg-primary/10 p-1.5 h-auto rounded-lg"
                            title="Duyuruyu Düzenle"
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDelete(ann.id)}
                            className="text-destructive hover:bg-destructive/10 p-1.5 h-auto rounded-lg"
                            title="Duyuruyu Sil"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xl font-black text-foreground mb-2">
                      {ann.title}
                    </h3>
                    <div className="text-foreground leading-relaxed">
                      <RichTextViewer content={ann.content} />
                    </div>
                  </div>
                </CardBody>
              </Card>
            );
          })}
        </div>
      )}

      {/* Duyuru Düzenleme Modalı */}
      <Modal
        isOpen={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        title="Duyuruyu Düzenle"
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          {editError && (
            <div className="p-3 rounded-xl bg-destructive/15 text-destructive text-sm font-semibold">
              ⚠️ {editError}
            </div>
          )}

          <Input
            label="Duyuru Başlığı"
            required
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
          />

          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">
              Duyuru İçeriği (Zengin Metin Editörü)
            </label>
            <RichTextEditor
              content={editContent}
              onChange={setEditContent}
            />
          </div>

          <div className="flex justify-end gap-2 pt-3">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setEditModalOpen(false)}
            >
              İptal
            </Button>
            <Button type="submit" loading={savingEdit} className="font-bold">
              Değişiklikleri Kaydet
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
