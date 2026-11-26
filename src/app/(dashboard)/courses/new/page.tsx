"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { RichTextEditor } from "@/components/editor/RichTextEditor";
import { ArrowLeft, Sparkles, BookOpen, FileText } from "lucide-react";

export default function NewCoursePage() {
  const router = useRouter();
  const { data: session } = useSession();
  const [title, setTitle] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [content, setContent] = useState("");
  const [published, setPublished] = useState(true);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Öğrenci bu sayfaya doğrudan girmeye çalışırsa engelle
  if (session && session.user?.role === "STUDENT") {
    router.push("/courses");
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!title.trim()) {
      setError("Ders başlığı boş bırakılamaz.");
      return;
    }

    if (!shortDescription.trim()) {
      setError("Kısa açıklama boş bırakılamaz.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/courses", {
        method: "POST",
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
        setError(data.error || "Ders oluşturulurken bir hata oluştu.");
        setLoading(false);
        return;
      }

      router.push(`/courses/${data.id}`);
      router.refresh();
    } catch (err) {
      console.error(err);
      setError("Bağlantı hatası oluştu.");
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Link
        href="/courses"
        className="inline-flex items-center gap-2 text-sm font-bold text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="w-4 h-4" /> Dersler Listesine Dön
      </Link>

      <Card className="border-2 border-border/80">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-primary/15 text-primary flex items-center justify-center text-2xl font-black">
              <BookOpen className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-foreground">
                Yeni Robotik Atölyesi Oluştur
              </h1>
              <p className="text-sm text-muted-foreground">
                Başlık, kısa açıklama ve zengin metin editörüyle ders içeriğinizi hazırlayın.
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
              placeholder="Örn: Scratch ile Blok Tabanlı Kodlama 101"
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
                placeholder="Ders kartında ve genel listede gösterilecek 1-2 cümlelik özet..."
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                className="w-full px-4 py-2.5 text-base bg-card text-card-foreground border-2 border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent transition-all"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-secondary" />
                Ders İçeriği & Müfredat (Zengin Metin Editörü - Yalnızca Kayıtlı Öğrenciler Görür)
              </label>
              <RichTextEditor
                content={content}
                onChange={setContent}
                placeholder="Dersin kapsamlı içeriği, adımları, robotik ipuçları ve yönergeleri buraya yazın..."
              />
            </div>

            <div className="flex items-center gap-3 p-4 rounded-xl bg-muted/40 border border-border">
              <input
                type="checkbox"
                id="published"
                checked={published}
                onChange={(e) => setPublished(e.target.checked)}
                className="w-5 h-5 accent-primary rounded cursor-pointer"
              />
              <label htmlFor="published" className="cursor-pointer select-none">
                <span className="font-bold text-sm text-foreground block">
                  Dersi Hemen Yayına Al
                </span>
                <span className="text-xs text-muted-foreground block">
                  İşaretlendiğinde öğrenciler dersi listede görebilir ve katılma isteği gönderebilir.
                </span>
              </label>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-border">
              <Link href="/courses">
                <Button type="button" variant="ghost">
                  İptal
                </Button>
              </Link>
              <Button type="submit" loading={loading} className="px-6 font-bold shadow-md shadow-primary/20">
                🚀 Dersi Oluştur
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
