// Rewrites converter output into what the editor schema can hold, counting changes.
import render from "dom-serializer";
import { Element, Text, isTag, isText, type ChildNode, type ParentNode } from "domhandler";
import { appendChild, findAll, removeElement, replaceElement } from "domutils";
import { parseDocument } from "htmlparser2";

const FORMATTING = new Set(["a", "strong", "b", "em", "i", "u", "s"]);
const CELL_BLOCKS = new Set(["p", "div", "ul", "ol", "li", "blockquote", "pre", "h1", "h2", "h3"]);

export type Changes = { images: number; tables: number; headings: number; links: number; code: number };

function elements(root: ParentNode, ...names: string[]) {
  return findAll((el) => names.includes(el.name), root.children);
}

function hasAncestor(node: ChildNode, test: (name: string) => boolean) {
  for (let parent = node.parent; parent && isTag(parent as ChildNode); parent = parent.parent) {
    if (test((parent as Element).name)) return true;
  }
  return false;
}

/** Replaces an element with its own children. */
function unwrap(el: Element) {
  const parent = el.parent!;
  const index = parent.children.indexOf(el);
  parent.children.splice(index, 1, ...el.children);
  el.children.forEach((child) => (child.parent = parent));
  parent.children.forEach((child, i) => {
    child.prev = parent.children[i - 1] ?? null;
    child.next = parent.children[i + 1] ?? null;
  });
}

/** The inline content of a table cell, with blocks separated by spaces. */
function inline(nodes: ChildNode[]): ChildNode[] {
  return nodes.flatMap((node) =>
    isTag(node) && CELL_BLOCKS.has(node.name) ? [...inline(node.children), new Text(" ")] : [node],
  );
}

function trimEnds(nodes: ChildNode[]) {
  const blank = (node?: ChildNode) => node !== undefined && isText(node) && !node.data.trim();
  while (blank(nodes[0])) nodes.shift();
  while (blank(nodes.at(-1))) nodes.pop();
  return nodes;
}

function flattenTable(table: Element) {
  const paragraphs: Element[] = [];
  for (const part of elements(table, "caption", "tr")) {
    const paragraph = new Element("p", {});
    const cells = part.name === "caption" ? [part] : part.children.filter(isTag);
    cells.forEach((cell, i) => {
      if (i > 0) appendChild(paragraph, new Text(" | "));
      trimEnds(inline([...cell.children])).forEach((node) => appendChild(paragraph, node));
    });
    paragraphs.push(paragraph);
  }
  if (paragraphs.length === 0) return removeElement(table);
  replaceElement(table, paragraphs[0]);
  const parent = paragraphs[0].parent!;
  parent.children.splice(parent.children.indexOf(paragraphs[0]) + 1, 0, ...paragraphs.slice(1));
  paragraphs.forEach((p) => (p.parent = parent));
}

export function normalizeForEditor(html: string) {
  const root = parseDocument(html);
  const changes: Changes = { images: 0, tables: 0, headings: 0, links: 0, code: 0 };

  for (const el of elements(root, "del", "strike")) el.name = "s";

  // Task list checkboxes become text so their state survives.
  for (const input of elements(root, "input")) {
    if (input.attribs.type === "checkbox") {
      replaceElement(input, new Text("checked" in input.attribs ? "[x]" : "[ ]"));
    }
  }

  for (const img of elements(root, "img")) {
    changes.images++;
    const parent = img.parent as Element;
    removeElement(img);
    // Do not leave a blank line where a standalone image was.
    if (parent.name === "p" && parent.children.every((c) => isText(c) && !c.data.trim())) removeElement(parent);
  }

  for (const heading of elements(root, "h4", "h5", "h6")) {
    heading.name = "h3";
    changes.headings++;
  }

  for (const link of elements(root, "a")) {
    const href = link.attribs.href?.trim();
    // Same rule as the sanitizer. Anchors without href are invisible bookmarks.
    if (href && /^(https?|mailto):/i.test(href)) continue;
    if (href) changes.links++;
    unwrap(link);
  }

  // The editor's code style cannot be combined with other formatting.
  for (const code of elements(root, "code")) {
    if (hasAncestor(code, (name) => name === "pre")) continue;
    const mixed =
      hasAncestor(code, (name) => FORMATTING.has(name)) || elements(code, ...FORMATTING).length > 0;
    if (!mixed) continue;
    changes.code++;
    unwrap(code);
  }

  // Innermost first, so nested tables are flattened into their parent cell.
  for (const table of elements(root, "table").reverse()) {
    changes.tables++;
    flattenTable(table);
  }

  // The editor collapses tabs, so keep their width as spaces.
  const expandTabs = (nodes: ChildNode[]) => {
    for (const node of nodes) {
      if (isText(node) && node.data.trim()) node.data = node.data.replaceAll("\t", "    ");
      else if (isTag(node) && node.name !== "pre") expandTabs(node.children);
    }
  };
  expandTabs(root.children);

  return { html: render(root, { encodeEntities: "utf8" }), changes };
}

export function describeChanges({ images, tables, headings, links, code }: Changes) {
  const say = (n: number, one: string, many: string) => (n === 0 ? [] : [`${n} ${n === 1 ? one : many}`]);
  return [
    ...say(images, "image was removed (images are not supported)", "images were removed (images are not supported)"),
    ...say(tables, "table was converted to plain text", "tables were converted to plain text"),
    ...say(headings, "heading below level 3 was changed to Heading 3", "headings below level 3 were changed to Heading 3"),
    ...say(links, "link was removed and its text kept (only web and email links are supported)", "links were removed and their text kept (only web and email links are supported)"),
    ...say(code, "inline code style was removed to keep other formatting", "inline code styles were removed to keep other formatting"),
  ];
}
