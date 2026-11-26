"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import {
  LayoutDashboard,
  BookOpen,
  ClipboardList,
  Bell,
  Users,
  User,
  LogOut,
  Sparkles,
  Award,
} from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { Badge } from "@/components/ui/Badge";

interface SidebarProps {
  onClose?: () => void;
}

export function Sidebar({ onClose }: SidebarProps) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const role = session?.user?.role;

  const links = [
    {
      name: "Kontrol Paneli",
      href: "/dashboard",
      icon: LayoutDashboard,
      roles: ["STUDENT", "TEACHER", "ADMIN"],
    },
    {
      name: "Dersler",
      href: "/courses",
      icon: BookOpen,
      roles: ["STUDENT", "TEACHER", "ADMIN"],
    },
    {
      name: "Ödevler",
      href: "/assignments",
      icon: ClipboardList,
      roles: ["STUDENT", "TEACHER", "ADMIN"],
    },
    {
      name: "Notlarım",
      href: "/grades",
      icon: Award,
      roles: ["STUDENT", "ADMIN"],
    },
    {
      name: "Duyurular",
      href: "/announcements",
      icon: Bell,
      roles: ["STUDENT", "TEACHER", "ADMIN"],
    },
    {
      name: "Üye Yönetimi",
      href: "/users",
      icon: Users,
      roles: ["TEACHER", "ADMIN"],
    },
    {
      name: "Profilim",
      href: "/profile",
      icon: User,
      roles: ["STUDENT", "TEACHER", "ADMIN"],
    },
  ];

  const filteredLinks = links.filter(
    (link) => role && link.roles.includes(role)
  );

  const getRoleLabel = (r?: string) => {
    switch (r) {
      case "ADMIN":
        return { text: "Yönetici", variant: "danger" as const };
      case "TEACHER":
        return { text: "Eğitmen", variant: "warning" as const };
      case "STUDENT":
        return { text: "Öğrenci", variant: "success" as const };
      default:
        return { text: "Misafir", variant: "default" as const };
    }
  };

  const roleInfo = getRoleLabel(role);

  return (
    <aside className="w-64 h-full flex flex-col bg-card border-r border-border select-none shadow-sm">
      {/* Logo & Başlık */}
      <div className="p-6 border-b border-border flex items-center justify-between">
        <Link
          href="/dashboard"
          onClick={onClose}
          className="flex items-center gap-3 group"
        >
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-primary to-orange-400 flex items-center justify-center shadow-md group-hover:scale-105 transition-transform text-2xl">
            🤖
          </div>
          <div>
            <h1 className="font-extrabold text-xl tracking-tight text-foreground flex items-center gap-1">
              Robo<span className="text-primary">Kod</span>
              <Sparkles className="w-4 h-4 text-secondary inline" />
            </h1>
            <p className="text-xs text-muted-foreground font-medium">
              E-Öğrenme Atölyesi
            </p>
          </div>
        </Link>
      </div>

      {/* Menü Linkleri */}
      <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
        {filteredLinks.map((item) => {
          const Icon = item.icon;
          const isActive =
            pathname === item.href ||
            (item.href !== "/dashboard" && pathname.startsWith(item.href));

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onClose}
              className={`flex items-center gap-3.5 px-4 py-3 rounded-2xl text-base font-semibold transition-all duration-150 ${
                isActive
                  ? "bg-primary text-primary-foreground shadow-sm shadow-primary/20 scale-[1.02]"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/40"
              }`}
            >
              <Icon className={`w-5 h-5 ${isActive ? "text-white" : ""}`} />
              <span>{item.name}</span>
            </Link>
          );
        })}
      </nav>

      {/* Kullanıcı Profili ve Ayarlar */}
      <div className="p-4 border-t border-border bg-muted/10 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-secondary text-secondary-foreground font-bold flex items-center justify-center shrink-0 text-base shadow-sm">
              {session?.user?.name?.[0]?.toUpperCase() || "R"}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold truncate text-foreground">
                {session?.user?.name || "Kullanıcı"}
              </p>
              <Badge variant={roleInfo.variant} className="text-[11px] py-0 px-2 mt-0.5">
                {roleInfo.text}
              </Badge>
            </div>
          </div>
          <ThemeToggle />
        </div>

        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm font-semibold rounded-xl text-destructive hover:bg-destructive/10 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>Çıkış Yap</span>
        </button>
      </div>
    </aside>
  );
}

