"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { RichTextViewer } from "@/components/editor/RichTextViewer";
import { RichTextEditor } from "@/components/editor/RichTextEditor";
import {
  BookOpen,
  ArrowLeft,
  ArrowRight,
  Edit,
  Trash2,
  ListOrdered,
  Sparkles,
} from "lucide-react";

export default function LessonDetailPage() {
  const params = useParams();
  const router = useRouter();
  const courseId = params.id as string;
  const lessonId = params.lessonId as string;

  const [lesson, setLesson] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Düzenleme Modalı
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [order, setOrder] = useState("1");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadLesson = async () => {
    try {
      const res = await fetch(`/api/courses/${courseId}/lessons/${lessonId}`);
      if (!res.ok) {
        router.push(`/courses/${courseId}`);
        return;
      }
      const data = await res.json();
      setLesson(data);
      setTitle(data.title || "");
      setContent(data.content || "");
      setOrder(String(data.order || 1));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (courseId && lessonId) {
      loadLesson();
    }
  }, [courseId, lessonId]);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSaving(true);

    try {
      const res = await fetch(`/api/courses/${courseId}/lessons/${lessonId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          content,
          order: parseInt(order, 10) || 1,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Güncelleme başarısız.");
      } else {
        setEditModalOpen(false);
        await loadLesson();
      }
    } catch (err) {
      setError("Bağlantı hatası oluştu.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Bu konuyu silmek istediğinizden emin misiniz?")) {
      return;
    }

    try {
      const res = await fetch(`/api/courses/${courseId}/lessons/${lessonId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        router.push(`/courses/${courseId}`);
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <p className="text-muted-foreground animate-pulse">Konu yükleniyor...</p>
      </div>
    );
  }

  if (!lesson) return null;

  // Sıradaki ve önceki konular
  const allLessons = lesson.course?.lessons || [];
  const currentIndex = allLessons.findIndex((l: any) => l.id === lessonId);
  const prevLesson = currentIndex > 0 ? allLessons[currentIndex - 1] : null;
  const nextLesson =
    currentIndex >= 0 && currentIndex < allLessons.length - 1
      ? allLessons[currentIndex + 1]
      : null;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Üst Navigasyon */}
      <div className="flex items-center justify-between">
        <Link
          href={`/courses/${courseId}`}
          className="inline-flex items-center gap-2 text-sm font-bold text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> {lesson.course?.title}
        </Link>

        {lesson.isOwnerOrAdmin && (
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setEditModalOpen(true)}
              className="font-bold"
            >
              <Edit className="w-4 h-4 mr-1" /> Düzenle
            </Button>
            <Button
              size="sm"
              variant="danger"
              onClick={handleDelete}
              className="font-bold"
            >
              <Trash2 className="w-4 h-4 mr-1" /> Sil
            </Button>
          </div>
        )}
      </div>

      {/* Ders İçeriği Kartı */}
      <Card className="border-2 border-border/80">
        <CardHeader className="border-b border-border pb-6">
          <div className="flex items-center gap-2 text-xs font-bold text-primary mb-2">
            <span className="w-6 h-6 rounded-lg bg-primary/10 flex items-center justify-center">
              {lesson.order}
            </span>
            <span>BÖLÜM {lesson.order}</span>
          </div>
          <h1 className="text-3xl font-black text-foreground">
            {lesson.title}
          </h1>
        </CardHeader>

        <CardBody className="p-6 md:p-8">
          <RichTextViewer content={lesson.content} className="text-lg leading-relaxed" />
        </CardBody>
      </Card>

      {/* Önceki / Sonraki Konu Butonları */}
      <div className="flex items-center justify-between pt-4">
        {prevLesson ? (
          <Link href={`/courses/${courseId}/lessons/${prevLesson.id}`}>
            <Button variant="ghost" className="font-bold">
              <ArrowLeft className="w-4 h-4 mr-1.5" /> Önceki: {prevLesson.title}
            </Button>
          </Link>
        ) : (
          <div />
        )}

        {nextLesson ? (
          <Link href={`/courses/${courseId}/lessons/${nextLesson.id}`}>
            <Button variant="primary" className="font-bold">
              Sonraki: {nextLesson.title} <ArrowRight className="w-4 h-4 ml-1.5" />
            </Button>
          </Link>
        ) : (
          <Link href={`/courses/${courseId}`}>
            <Button variant="secondary" className="font-bold">
              Dersi Bitir & Geri Dön ✨
            </Button>
          </Link>
        )}
      </div>

      {/* Düzenleme Modalı */}
      <Modal
        isOpen={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        title="Konuyu Düzenle"
      >
        <form onSubmit={handleUpdate} className="space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-destructive/15 text-destructive text-sm font-semibold">
              ⚠️ {error}
            </div>
          )}

          <Input
            label="Konu Başlığı"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />

          <Input
            label="Sıra Numarası"
            type="number"
            min="1"
            value={order}
            onChange={(e) => setOrder(e.target.value)}
          />

          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">
              Konu İçeriği (Biçimli Metin Editörü)
            </label>
            <RichTextEditor content={content} onChange={setContent} />
          </div>

          <div className="flex justify-end gap-2 pt-3">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setEditModalOpen(false)}
            >
              İptal
            </Button>
            <Button type="submit" loading={saving}>
              Değişiklikleri Kaydet
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

