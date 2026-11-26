"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Sparkles } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await signIn("credentials", {
        email: email.trim().toLowerCase(),
        password,
        redirect: false,
      });

      if (res?.error) {
        setError(res.error || "Giriş başarısız. Lütfen bilgilerinizi kontrol edin.");
        setLoading(false);
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      console.error(err);
      setError("Beklenmeyen bir hata oluştu.");
      setLoading(false);
    }
  };

  return (
    <Card className="shadow-2xl border-2 border-border/80">
      <CardHeader className="text-center pt-8 pb-4">
        <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-primary to-orange-400 mx-auto flex items-center justify-center text-3xl shadow-lg mb-3">
          🤖
        </div>
        <h1 className="text-2xl font-black text-foreground flex items-center justify-center gap-1.5">
          Robo<span className="text-primary">Kod</span> Atölyesi
          <Sparkles className="w-5 h-5 text-secondary" />
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Kodlama serüvenine devam etmek için giriş yap!
        </p>
      </CardHeader>

      <CardBody className="p-6">
        {error && (
          <div className="mb-5 p-3.5 rounded-xl bg-destructive/15 border border-destructive/30 text-destructive text-sm font-semibold flex items-center gap-2">
            ⚠️ {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="E-posta Adresi"
            type="email"
            required
            placeholder="ornek@robokod.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <Input
            label="Şifre"
            type="password"
            required
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <Button
            type="submit"
            loading={loading}
            className="w-full text-base py-3 mt-2 shadow-lg shadow-primary/20"
          >
            🚀 Giriş Yap
          </Button>
        </form>

        <div className="mt-6 pt-5 border-t border-border text-center text-sm text-muted-foreground">
          Hesabın yok mu?{" "}
          <Link
            href="/register"
            className="text-primary font-bold hover:underline"
          >
            Hemen Kayıt Ol! ✨
          </Link>
        </div>

        <div className="mt-4 p-3 bg-muted/40 rounded-xl text-xs text-muted-foreground space-y-1">
          <p className="font-bold text-foreground">💡 Test Hesapları:</p>
          <p>👑 Admin: <code>admin@robokod.com</code> / <code>Admin123!</code></p>
          <p>👩‍🏫 Öğretmen: <code>ogretmen@robokod.com</code> / <code>Ogretmen123!</code></p>
          <p>👦 Öğrenci: <code>ogrenci@robokod.com</code> / <code>Ogrenci123!</code></p>
        </div>
      </CardBody>
    </Card>
  );
}

