// The editor schema must match the allowlist in sanitize.ts.
import type { Attributes } from "@tiptap/core";
import { CodeBlock } from "@tiptap/extension-code-block";
import { Link } from "@tiptap/extension-link";
import { OrderedList } from "@tiptap/extension-list";
import { Placeholder } from "@tiptap/extensions";
import { StarterKit } from "@tiptap/starter-kit";

const isAllowedUri = (url: string) => /^(https?|mailto):/i.test((url ?? "").trim());

export const editorExtensions = [
  StarterKit.configure({
    heading: { levels: [1, 2, 3] },
    // Replaced below with narrower versions.
    codeBlock: false,
    link: false,
    orderedList: false,
    // It edits the document on load, which would autosave just by opening it.
    trailingNode: false,
  }),
  // No language attribute, so no language classes.
  CodeBlock.extend({ addAttributes: () => ({}) }),
  // Only `start`: the sanitizer strips `type`.
  OrderedList.extend({
    addAttributes() {
      const { start } = this.parent!() as Attributes;
      return { start };
    },
  }),
  // No `class` or `title` attributes.
  Link.extend({
    addAttributes() {
      const { href, target, rel } = this.parent!() as Attributes;
      return { href, target, rel };
    },
  }).configure({
    openOnClick: false,
    defaultProtocol: "https",
    isAllowedUri,
    HTMLAttributes: { target: "_blank", rel: "noopener noreferrer" },
  }),
  Placeholder.configure({ placeholder: "Start writing..." }),
];
