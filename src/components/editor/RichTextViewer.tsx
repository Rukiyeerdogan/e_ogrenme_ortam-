"use client";

import React from "react";
import { sanitizeHtml } from "@/lib/sanitize";

interface RichTextViewerProps {
  content?: string | null;
  className?: string;
}

export function RichTextViewer({ content, className = "" }: RichTextViewerProps) {
  if (!content) {
    return <span className="text-muted-foreground italic text-sm">İçerik belirtilmemiş.</span>;
  }

  const cleanHtml = sanitizeHtml(content);

  return (
    <div
      className={`tiptap prose dark:prose-invert max-w-none text-foreground break-words ${className}`}
      dangerouslySetInnerHTML={{ __html: cleanHtml }}
    />
  );
}

