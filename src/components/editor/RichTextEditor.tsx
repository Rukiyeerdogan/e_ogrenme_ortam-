"use client";

import React, { useEffect } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import {
  Bold,
  Italic,
  Heading1,
  Heading2,
  List,
  ListOrdered,
  Link as LinkIcon,
  Unlink,
} from "lucide-react";

interface RichTextEditorProps {
  content?: string;
  onChange?: (html: string) => void;
  placeholder?: string;
}

export function RichTextEditor({
  content = "",
  onChange,
  placeholder = "Buraya yazmaya başlayın...",
}: RichTextEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3],
        },
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: "text-primary underline cursor-pointer",
        },
      }),
    ],
    content,
    editorProps: {
      attributes: {
        class:
          "min-h-[160px] max-h-[400px] overflow-y-auto px-4 py-3 focus:outline-none tiptap bg-background text-foreground rounded-b-xl",
      },
    },
    onUpdate: ({ editor }) => {
      onChange?.(editor.getHTML());
    },
  });

  // Dışarıdan content güncellendiğinde senkronize et
  useEffect(() => {
    if (editor && content !== editor.getHTML()) {
      editor.commands.setContent(content || "");
    }
  }, [content, editor]);

  if (!editor) {
    return <div className="border border-input rounded-xl p-4 min-h-[160px] animate-pulse bg-muted/20" />;
  }

  const setLink = () => {
    const previousUrl = editor.getAttributes("link").href;
    const url = window.prompt("Bağlantı (URL) adresini girin:", previousUrl);

    if (url === null) return;
    if (url === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }

    editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
  };

  return (
    <div className="border border-input rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-primary/50 transition-all bg-card">
      {/* Araç Çubuğu */}
      <div className="flex flex-wrap items-center gap-1 p-2 bg-muted/30 border-b border-border">
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBold().run()}
          disabled={!editor.can().chain().focus().toggleBold().run()}
          className={`p-2 rounded-lg transition-colors ${
            editor.isActive("bold")
              ? "bg-primary text-primary-foreground font-bold"
              : "hover:bg-muted text-muted-foreground hover:text-foreground"
          }`}
          title="Kalın"
        >
          <Bold className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          disabled={!editor.can().chain().focus().toggleItalic().run()}
          className={`p-2 rounded-lg transition-colors ${
            editor.isActive("italic")
              ? "bg-primary text-primary-foreground font-bold"
              : "hover:bg-muted text-muted-foreground hover:text-foreground"
          }`}
          title="İtalik"
        >
          <Italic className="w-4 h-4" />
        </button>

        <div className="w-px h-5 bg-border mx-1" />

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
          className={`p-2 rounded-lg transition-colors ${
            editor.isActive("heading", { level: 1 })
              ? "bg-primary text-primary-foreground font-bold"
              : "hover:bg-muted text-muted-foreground hover:text-foreground"
          }`}
          title="Büyük Başlık (H1)"
        >
          <Heading1 className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          className={`p-2 rounded-lg transition-colors ${
            editor.isActive("heading", { level: 2 })
              ? "bg-primary text-primary-foreground font-bold"
              : "hover:bg-muted text-muted-foreground hover:text-foreground"
          }`}
          title="Orta Başlık (H2)"
        >
          <Heading2 className="w-4 h-4" />
        </button>

        <div className="w-px h-5 bg-border mx-1" />

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={`p-2 rounded-lg transition-colors ${
            editor.isActive("bulletList")
              ? "bg-primary text-primary-foreground font-bold"
              : "hover:bg-muted text-muted-foreground hover:text-foreground"
          }`}
          title="Madde İşaretli Liste"
        >
          <List className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={`p-2 rounded-lg transition-colors ${
            editor.isActive("orderedList")
              ? "bg-primary text-primary-foreground font-bold"
              : "hover:bg-muted text-muted-foreground hover:text-foreground"
          }`}
          title="Numaralı Liste"
        >
          <ListOrdered className="w-4 h-4" />
        </button>

        <div className="w-px h-5 bg-border mx-1" />

        <button
          type="button"
          onClick={setLink}
          className={`p-2 rounded-lg transition-colors ${
            editor.isActive("link")
              ? "bg-secondary text-secondary-foreground"
              : "hover:bg-muted text-muted-foreground hover:text-foreground"
          }`}
          title="Bağlantı Ekle"
        >
          <LinkIcon className="w-4 h-4" />
        </button>

        {editor.isActive("link") && (
          <button
            type="button"
            onClick={() => editor.chain().focus().unsetLink().run()}
            className="p-2 rounded-lg hover:bg-muted text-destructive transition-colors"
            title="Bağlantıyı Kaldır"
          >
            <Unlink className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* İçerik Alanı */}
      <EditorContent editor={editor} />
    </div>
  );
}

