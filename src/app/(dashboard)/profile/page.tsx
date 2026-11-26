"use client";

import React, { useEffect, useState } from "react";
import { useSession, signOut } from "next-auth/react";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { RichTextEditor } from "@/components/editor/RichTextEditor";
import { User, Sparkles, Check, AlertCircle, Trash2 } from "lucide-react";

export default function ProfilePage() {
  const { data: session, update } = useSession();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("");
  const [about, setAbout] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    async function loadProfile() {
      try {
        const res = await fetch("/api/profile");
        if (res.ok) {
          const data = await res.json();
          setName(data.name || "");
          setEmail(data.email || "");
          setRole(data.role || "");
          setAbout(data.about || "");
        }
      } catch (err) {
        console.error("Profil yüklenemedi", err);
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, about }),
      });

      const data = await res.json();

      if (!res.ok) {
        setMessage({ type: "error", text: data.error || "Güncelleme başarısız." });
      } else {
        setMessage({ type: "success", text: "Profil bilgileriniz başarıyla kaydedildi! 🎉" });
        await update();
      }
    } catch (err) {
      setMessage({ type: "error", text: "Bir bağlantı hatası oluştu." });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSelf = async () => {
    if (!window.confirm("Hesabınızı silmek istediğinize emin misiniz? Bu işlem geri alınamaz ve tüm ders kayıtlarınız, ödevleriniz silinecektir!")) {
      return;
    }

    setDeleting(true);
    try {
      const res = await fetch("/api/profile", {
        method: "DELETE",
      });

      if (res.ok) {
        alert("Hesabınız silindi. Oturumunuz kapatılıyor.");
        signOut({ callbackUrl: "/login" });
      } else {
        const data = await res.json();
        alert(data.error || "Hesap silinemedi.");
        setDeleting(false);
      }
    } catch (err) {
      alert("Bağlantı hatası oluştu.");
      setDeleting(false);
    }
  };

  const getRoleBadge = (r: string) => {
    switch (r) {
      case "ADMIN":
        return <Badge variant="danger">Yönetici (Admin)</Badge>;
      case "TEACHER":
        return <Badge variant="warning">Öğretmen (Eğitmen)</Badge>;
      case "STUDENT":
        return <Badge variant="success">Öğrenci</Badge>;
      default:
        return <Badge variant="default">{r}</Badge>;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <p className="text-muted-foreground animate-pulse">Profil yükleniyor...</p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-foreground flex items-center gap-2">
            <User className="w-8 h-8 text-primary" /> Profilim
          </h1>
          <p className="text-muted-foreground text-sm">
            Kişisel bilgilerinizi ve atölye biyografinizi buradan düzenleyin.
          </p>
        </div>
      </div>

      {message && (
        <div
          className={`p-4 rounded-2xl flex items-center gap-3 text-sm font-semibold animate-in fade-in ${
            message.type === "success"
              ? "bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400"
              : "bg-destructive/15 border border-destructive/30 text-destructive"
          }`}
        >
          {message.type === "success" ? (
            <Check className="w-5 h-5 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 shrink-0" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center gap-4">
          <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-primary to-orange-400 text-white font-black text-2xl flex items-center justify-center shadow-lg">
            {name?.[0]?.toUpperCase() || "R"}
          </div>
          <div>
            <h2 className="text-xl font-bold text-foreground">{name}</h2>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xs text-muted-foreground">{email}</span>
              {getRoleBadge(role)}
            </div>
          </div>
        </CardHeader>

        <CardBody className="p-6">
          <form onSubmit={handleSave} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Adınız Soyadınız"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />

              <Input
                label="E-posta Adresi (Değiştirilemez)"
                type="email"
                disabled
                value={email}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-primary" />
                Hakkımda (Biçimli Metin Editörü)
              </label>
              <RichTextEditor
                content={about}
                onChange={setAbout}
                placeholder="Kendinden, ilgi duyduğun robotik ve kodlama konularından bahset..."
              />
              <p className="text-xs text-muted-foreground mt-1.5">
                Profilinizdeki bu açıklama öğretmen ve diğer atölye üyeleri tarafından görüntülenebilir.
              </p>
            </div>

            <div className="flex justify-end pt-4 border-t border-border">
              <Button
                type="submit"
                loading={saving}
                className="px-8 shadow-md shadow-primary/20 font-bold"
              >
                💾 Değişiklikleri Kaydet
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>

      {/* Hesap Silme Bölümü */}
      <Card className="border border-destructive/30 bg-destructive/5">
        <CardBody className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-bold text-base text-destructive flex items-center gap-2">
              <Trash2 className="w-5 h-5" /> Hesabımı Sil
            </h3>
            <p className="text-xs text-muted-foreground mt-1">
              Hesabınızı ve tüm ilişkili atölye kayıtlarınızı kalıcı olarak siler.
            </p>
          </div>

          <Button
            type="button"
            variant="danger"
            size="sm"
            loading={deleting}
            onClick={handleDeleteSelf}
            className="font-bold shrink-0"
          >
            Hesabımı Kalıcı Olarak Sil
          </Button>
        </CardBody>
      </Card>
    </div>
  );
}
