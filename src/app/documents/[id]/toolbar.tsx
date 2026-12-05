"use client";

import { useEditorState, type Editor } from "@tiptap/react";
import { Icon, type IconName } from "./toolbar-icons";

const LEVELS = [1, 2, 3] as const;

export function Toolbar({ editor }: { editor: Editor }) {
  const active = useEditorState({
    editor,
    selector: ({ editor }) => ({
      canUndo: editor.can().undo(),
      canRedo: editor.can().redo(),
      level: LEVELS.find((level) => editor.isActive("heading", { level })) ?? 0,
      bold: editor.isActive("bold"),
      italic: editor.isActive("italic"),
      underline: editor.isActive("underline"),
      strike: editor.isActive("strike"),
      bulletList: editor.isActive("bulletList"),
      orderedList: editor.isActive("orderedList"),
      blockquote: editor.isActive("blockquote"),
    }),
  });

  const chain = () => editor.chain().focus();

  function button(icon: IconName, label: string, shortcut: string, run: () => void, state: { on?: boolean; disabled?: boolean }) {
    return (
      <button
        type="button"
        aria-label={label}
        aria-pressed={state.on}
        title={`${label} (${shortcut})`}
        disabled={state.disabled}
        // Keeps the editor selection while clicking.
        onMouseDown={(event) => event.preventDefault()}
        onClick={run}
        className="rounded p-1.5 hover:bg-app disabled:opacity-40 aria-pressed:bg-accent-soft aria-pressed:text-accent-hover"
      >
        <Icon name={icon} />
      </button>
    );
  }

  const divider = <span aria-hidden className="mx-1 h-5 w-px bg-line" />;

  return (
    <div
      role="toolbar"
      aria-label="Formatting"
      className="sticky top-0 z-10 flex flex-wrap items-center justify-center gap-0.5 border-b border-line bg-surface px-3 py-1"
    >
      {button("undo", "Undo", "Cmd/Ctrl+Z", () => chain().undo().run(), { disabled: !active.canUndo })}
      {button("redo", "Redo", "Cmd/Ctrl+Shift+Z", () => chain().redo().run(), { disabled: !active.canRedo })}
      {divider}
      <select
        value={active.level}
        onChange={(event) => {
          const level = LEVELS.find((l) => l === Number(event.target.value));
          if (level) chain().setHeading({ level }).run();
          else chain().setParagraph().run();
        }}
        aria-label="Block type"
        title="Block type (Cmd/Ctrl+Alt+0 to 3)"
        className="rounded border border-line bg-surface px-2 py-1 text-sm"
      >
        <option value={0}>Normal text</option>
        {LEVELS.map((level) => (
          <option key={level} value={level}>
            Heading {level}
          </option>
        ))}
      </select>
      {divider}
      {button("bold", "Bold", "Cmd/Ctrl+B", () => chain().toggleBold().run(), { on: active.bold })}
      {button("italic", "Italic", "Cmd/Ctrl+I", () => chain().toggleItalic().run(), { on: active.italic })}
      {button("underline", "Underline", "Cmd/Ctrl+U", () => chain().toggleUnderline().run(), { on: active.underline })}
      {button("strike", "Strikethrough", "Cmd/Ctrl+Shift+S", () => chain().toggleStrike().run(), { on: active.strike })}
      {divider}
      {button("bulletList", "Bulleted list", "Cmd/Ctrl+Shift+8", () => chain().toggleBulletList().run(), { on: active.bulletList })}
      {button("orderedList", "Numbered list", "Cmd/Ctrl+Shift+7", () => chain().toggleOrderedList().run(), { on: active.orderedList })}
      {divider}
      {button("blockquote", "Blockquote", "Cmd/Ctrl+Shift+B", () => chain().toggleBlockquote().run(), { on: active.blockquote })}
    </div>
  );
}
