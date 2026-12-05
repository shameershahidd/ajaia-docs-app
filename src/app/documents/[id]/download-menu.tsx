"use client";

import { useState } from "react";
import { Menu } from "@/components/menu";

type Props = { title: string; getHtml: () => string };

export function DownloadMenu({ title, getHtml }: Props) {
  const [failed, setFailed] = useState(false);

  async function markdown() {
    setFailed(false);
    try {
      // Loaded only when needed.
      const { markdownFilename, toMarkdown } = await import("@/lib/markdown-export");
      const url = URL.createObjectURL(new Blob([toMarkdown(getHtml())], { type: "text/markdown" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = markdownFilename(title);
      link.click();
      // Some browsers read the URL after click() returns.
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setFailed(true);
    }
  }

  return (
    <>
      <Menu
        trigger="Download"
        items={[
          { label: "Markdown (.md)", onSelect: () => void markdown() },
          { label: "PDF (print)", onSelect: () => window.print() },
        ]}
      />
      {failed && (
        <p role="alert" className="text-sm text-danger">
          Download failed.
        </p>
      )}
    </>
  );
}
