"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { RichTextEditor } from "@/components/editor/RichTextEditor";
import { ArrowLeft, Sparkles, BookOpen, FileText } from "lucide-react";

export default function EditCoursePage() {
  const params = useParams();
  const router = useRouter();
  const courseId = params.id as string;
  const { data: session } = useSession();

  const [title, setTitle] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [content, setContent] = useState("");
  const [published, setPublished] = useState(true);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function loadCourse() {
      try {
        const res = await fetch(`/api/courses/${courseId}`);
        if (!res.ok) {
          router.push("/courses");
          return;
        }
        const data = await res.json();

        // Yetkilendirme kontrolü: Yalnızca dersi oluşturan öğretmen veya admin düzenleyebilir
        if (!data.isOwner && !data.isTeacherOrAdmin) {
          router.push(`/courses/${courseId}`);
          return;
        }

        setTitle(data.title || "");
        setShortDescription(data.shortDescription || "");
        setContent(data.content || "");
        setPublished(data.published ?? true);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }

    if (courseId) {
      loadCourse();
    }
  }, [courseId, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!title.trim()) {
      setError("Ders başlığı boş bırakılamaz.");
      return;
    }

    setSaving(true);

    try {
      const res = await fetch(`/api/courses/${courseId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          shortDescription: shortDescription.trim(),
          content,
          published,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Ders güncellenirken bir hata oluştu.");
        setSaving(false);
        return;
      }

      router.push(`/courses/${courseId}`);
      router.refresh();
    } catch (err) {
      console.error(err);
      setError("Bağlantı hatası oluştu.");
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <p className="text-muted-foreground animate-pulse">Ders yükleniyor...</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Link
        href={`/courses/${courseId}`}
        className="inline-flex items-center gap-2 text-sm font-bold text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="w-4 h-4" /> Derse Geri Dön
      </Link>

      <Card className="border-2 border-border/80">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-secondary/15 text-secondary flex items-center justify-center text-2xl font-black">
              <BookOpen className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-foreground">
                Atölyeyi Düzenle
              </h1>
              <p className="text-sm text-muted-foreground">
                Yalnızca dersi oluşturan öğretmen başlık, kısa açıklama ve ders içeriğini güncelleyebilir.
              </p>
            </div>
          </div>
        </CardHeader>

        <CardBody className="p-6">
          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-destructive/15 border border-destructive/30 text-destructive text-sm font-semibold flex items-center gap-2">
              ⚠️ {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <Input
              label="Ders Başlığı"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />

            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-primary" />
                Kısa Açıklama (Herkes tarafından görülebilir)
              </label>
              <textarea
                required
                rows={2}
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                className="w-full px-4 py-2.5 text-base bg-card text-card-foreground border-2 border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent transition-all"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-secondary" />
                Ders İçeriği (Zengin Metin Editörü - Yalnızca Kayıtlı Öğrenciler ve Öğretmen Görür)
              </label>
              <RichTextEditor
                content={content}
                onChange={setContent}
              />
            </div>

            <div className="flex items-center gap-3 p-4 rounded-xl bg-muted/40 border border-border">
              <input
                type="checkbox"
                id="edit-published"
                checked={published}
                onChange={(e) => setPublished(e.target.checked)}
                className="w-5 h-5 accent-primary rounded cursor-pointer"
              />
              <label htmlFor="edit-published" className="cursor-pointer select-none">
                <span className="font-bold text-sm text-foreground block">
                  Ders Yayında
                </span>
                <span className="text-xs text-muted-foreground block">
                  Öğrenciler tarafından görüntülenebilir ve katılım isteği gönderilebilir.
                </span>
              </label>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-border">
              <Link href={`/courses/${courseId}`}>
                <Button type="button" variant="ghost">
                  İptal
                </Button>
              </Link>
              <Button type="submit" loading={saving} className="px-6 font-bold shadow-md shadow-primary/20">
                💾 Değişiklikleri Kaydet
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
