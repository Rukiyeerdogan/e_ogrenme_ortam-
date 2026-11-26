"use client";

import React, { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Users, Trash2, ShieldCheck, Search, AlertCircle } from "lucide-react";

export default function UsersPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  // İstemci tarafı yönlendirme güvencesi (Öğretmen ve Admin erişebilir)
  if (session && session.user?.role !== "TEACHER" && session.user?.role !== "ADMIN") {
    router.push("/dashboard");
    return null;
  }

  const loadUsers = async (q = "") => {
    try {
      const res = await fetch(`/api/users${q ? `?q=${encodeURIComponent(q)}` : ""}`);
      if (!res.ok) {
        if (res.status === 403) router.push("/dashboard");
        return;
      }
      const data = await res.json();
      setUsers(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleRoleChange = async (userId: string, newRole: string) => {
    setUpdatingId(userId);
    setError("");

    try {
      const res = await fetch(`/api/users/${userId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: newRole }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Rol güncellenemedi.");
      } else {
        await loadUsers(searchQuery);
      }
    } catch (err) {
      setError("Bağlantı hatası oluştu.");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteUser = async (userId: string, userName: string) => {
    if (!window.confirm(`${userName} isimli kullanıcıyı ve ilişkili tüm verilerini silmek istediğinize emin misiniz?`)) {
      return;
    }

    try {
      const res = await fetch(`/api/users/${userId}`, {
        method: "DELETE",
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Kullanıcı silinemedi.");
      } else {
        await loadUsers(searchQuery);
      }
    } catch (err) {
      setError("Bağlantı hatası");
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadUsers(searchQuery);
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case "ADMIN":
        return <Badge variant="danger">Yönetici (Admin)</Badge>;
      case "TEACHER":
        return <Badge variant="warning">Eğitmen</Badge>;
      case "STUDENT":
        return <Badge variant="success">Öğrenci</Badge>;
      default:
        return <Badge variant="default">{role}</Badge>;
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-foreground flex items-center gap-2">
            <Users className="w-8 h-8 text-primary" /> Kullanıcı & Rol Yönetimi
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Platformdaki tüm öğrencileri, eğitmenleri ve yöneticileri yetkilendirin.
          </p>
        </div>

        <form onSubmit={handleSearch} className="flex items-center gap-2 max-w-xs w-full">
          <Input
            placeholder="İsim veya e-posta ara..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="text-sm"
          />
          <Button type="submit" variant="secondary" size="sm">
            <Search className="w-4 h-4" />
          </Button>
        </form>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-destructive/15 border border-destructive/30 text-destructive text-sm font-semibold flex items-center gap-2">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <Card className="border-2 border-border/80 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/40 border-b border-border text-muted-foreground uppercase text-xs font-bold">
              <tr>
                <th className="px-6 py-4">Kullanıcı</th>
                <th className="px-6 py-4">Mevcut Rol</th>
                <th className="px-6 py-4">Rol Değiştir</th>
                <th className="px-6 py-4">Kayıt Tarihi</th>
                <th className="px-6 py-4 text-right">İşlemler</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-muted-foreground animate-pulse">
                    Kullanıcı listesi yükleniyor...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-muted-foreground">
                    Kullanıcı bulunamadı.
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const isCurrent = u.id === session?.user?.id;

                  return (
                    <tr key={u.id} className="hover:bg-muted/20 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-secondary/20 text-secondary font-black flex items-center justify-center shrink-0">
                            {u.name?.[0]?.toUpperCase()}
                          </div>
                          <div>
                            <div className="font-bold text-foreground flex items-center gap-1.5">
                              {u.name}
                              {isCurrent && (
                                <span className="text-[10px] bg-primary/20 text-primary px-1.5 py-0.5 rounded-md font-bold">
                                  Siz
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {u.email}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        {getRoleBadge(u.role)}
                      </td>

                      <td className="px-6 py-4">
                        {isCurrent ? (
                          <span className="text-xs text-muted-foreground italic">
                            Kendi rolünüzü değiştiremezsiniz
                          </span>
                        ) : (
                          <select
                            disabled={updatingId === u.id}
                            value={u.role}
                            onChange={(e) => handleRoleChange(u.id, e.target.value)}
                            className="bg-card border border-border rounded-xl px-3 py-1.5 text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                          >
                            <option value="STUDENT">Öğrenci</option>
                            <option value="TEACHER">Eğitmen</option>
                            <option value="ADMIN">Yönetici (Admin)</option>
                          </select>
                        )}
                      </td>

                      <td className="px-6 py-4 text-xs text-muted-foreground">
                        {new Date(u.createdAt).toLocaleDateString("tr-TR")}
                      </td>

                      <td className="px-6 py-4 text-right">
                        {!isCurrent && (
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() => handleDeleteUser(u.id, u.name)}
                            className="p-2 h-auto text-xs font-bold"
                            title="Kullanıcıyı Sil"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

