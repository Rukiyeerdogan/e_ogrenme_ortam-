"use client";

import { Menu } from "lucide-react";
import { useSession } from "next-auth/react";
import { Badge } from "@/components/ui/Badge";
import { ThemeToggle } from "./ThemeToggle";

interface NavbarProps {
  onMenuToggle: () => void;
}

export function Navbar({ onMenuToggle }: NavbarProps) {
  const { data: session } = useSession();
  const role = session?.user?.role;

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
    <header className="h-16 bg-card border-b border-border flex items-center justify-between px-4 md:px-6 sticky top-0 z-20">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuToggle}
          className="md:hidden p-2 rounded-xl hover:bg-muted text-foreground transition-colors"
          aria-label="Menüyü Aç"
        >
          <Menu className="w-6 h-6" />
        </button>
        <span className="text-xl font-extrabold tracking-tight md:hidden flex items-center gap-1">
          🤖 Robo<span className="text-primary">Kod</span>
        </span>
      </div>

      <div className="flex items-center gap-3">
        <div className="hidden sm:flex items-center gap-2">
          <span className="text-sm font-semibold text-foreground">
            {session?.user?.name}
          </span>
          <Badge variant={roleInfo.variant} className="text-xs">
            {roleInfo.text}
          </Badge>
        </div>
        <div className="md:hidden">
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}

