"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Sparkles } from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("STUDENT");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
          role,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Kayıt işlemi başarısız oldu.");
        setLoading(false);
        return;
      }

      // Kayıt başarılı -> otomatik oturum aç
      const signInRes = await signIn("credentials", {
        email: email.trim().toLowerCase(),
        password,
        redirect: false,
      });

      if (signInRes?.error) {
        router.push("/login");
      } else {
        router.push("/dashboard");
        router.refresh();
      }
    } catch (err) {
      console.error(err);
      setError("Bağlantı hatası oluştu.");
      setLoading(false);
    }
  };

  return (
    <Card className="shadow-2xl border-2 border-border/80">
      <CardHeader className="text-center pt-8 pb-4">
        <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-secondary to-purple-400 mx-auto flex items-center justify-center text-3xl shadow-lg mb-3">
          ⭐
        </div>
        <h1 className="text-2xl font-black text-foreground flex items-center justify-center gap-1.5">
          Aramıza Katıl!
          <Sparkles className="w-5 h-5 text-primary" />
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          RoboKod Atölyesi ile robotik dünyasını keşfet!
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
            label="Adınız Soyadınız"
            type="text"
            required
            placeholder="Örn: Ayşe Demir"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <Input
            label="E-posta Adresi"
            type="email"
            required
            placeholder="ornek@robokod.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <Input
            label="Şifre (En az 6 karakter)"
            type="password"
            required
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <Select
            label="Hesap Türü (Rolünüz)"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            options={[
              { value: "STUDENT", label: "👦 Öğrenci (Dersleri takip etmek istiyorum)" },
              { value: "TEACHER", label: "👩‍🏫 Eğitmen (Ders ve ödev hazırlamak istiyorum)" },
            ]}
          />

          <Button
            type="submit"
            variant="secondary"
            loading={loading}
            className="w-full text-base py-3 mt-2 shadow-lg shadow-secondary/20"
          >
            🎉 Kaydımı Tamamla
          </Button>
        </form>

        <div className="mt-6 pt-5 border-t border-border text-center text-sm text-muted-foreground">
          Zaten bir hesabın var mı?{" "}
          <Link
            href="/login"
            className="text-primary font-bold hover:underline"
          >
            Giriş Yap 🚀
          </Link>
        </div>
      </CardBody>
    </Card>
  );
}

