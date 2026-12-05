"use client";

import { EditorContent, useEditor } from "@tiptap/react";
import { useEffect, useState } from "react";
import { normalizeSourceWhitespace, parseOptions } from "@/lib/editor-content";
import { editorExtensions } from "@/lib/editor-extensions";
import { Toolbar } from "./toolbar";
import "./editor.css";

type Props = {
  content: string;
  editable: boolean;
  showToolbar: boolean;
  onChange: (html: string) => void;
};

export function DocumentEditor({ content, editable, showToolbar, onChange }: Props) {
  const [initialContent] = useState(() => normalizeSourceWhitespace(content));
  const editor = useEditor({
    extensions: editorExtensions,
    content: initialContent,
    parseOptions,
    editable,
    immediatelyRender: false,
    editorProps: {
      attributes: { role: "textbox", "aria-multiline": "true", "aria-label": "Document body" },
    },
    onUpdate: ({ editor, transaction }) => {
      if (transaction.docChanged) onChange(editor.getHTML());
    },
  });

  useEffect(() => {
    // false: changing editability is not a content change.
    editor?.setEditable(editable, false);
  }, [editor, editable]);

  return (
    <>
      {editor && showToolbar && <Toolbar editor={editor} />}
      <main className="flex flex-1 justify-center px-3 py-6 print:block print:p-0">
        <div className="paper">
          <EditorContent editor={editor} />
        </div>
      </main>
    </>
  );
}
