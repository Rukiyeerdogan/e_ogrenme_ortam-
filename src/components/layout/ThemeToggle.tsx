"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { Sun, Moon } from "lucide-react";

export function ThemeToggle() {
  const [mounted, setMounted] = useState(false);
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return <div className="w-10 h-10 rounded-full bg-muted/40 animate-pulse" />;
  }

  const isDark = theme === "dark";

  return (
    <button
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className="flex items-center justify-center w-10 h-10 rounded-full bg-secondary/15 hover:bg-secondary/25 text-foreground transition-all duration-200 border border-border shadow-sm active:scale-95"
      aria-label="Temayı değiştir"
      title={isDark ? "Açık Temaya Geç" : "Koyu Temaya Geç"}
    >
      {isDark ? (
        <Sun className="w-5 h-5 text-primary animate-in spin-in-90 duration-300" />
      ) : (
        <Moon className="w-5 h-5 text-secondary animate-in spin-in-90 duration-300" />
      )}
    </button>
  );
}

