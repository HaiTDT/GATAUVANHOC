import sanitizeHtml from "sanitize-html";

const ALLOWED_TAGS = [
  "p",
  "div",
  "br",
  "b",
  "strong",
  "i",
  "em",
  "u",
  "s",
  "strike",
  "h1",
  "h2",
  "h3",
  "h4",
  "blockquote",
  "ul",
  "ol",
  "li",
  "span",
  "sub",
  "sup"
];

const SAFE_COLOR = [
  /^#[0-9a-fA-F]{3,8}$/,
  /^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)$/
];

const ALLOWED_STYLES: sanitizeHtml.IOptions["allowedStyles"] = {
  "*": {
    color: SAFE_COLOR,
    "background-color": SAFE_COLOR,
    "font-family": [/^[a-zA-Z0-9\s,'"-]+$/],
    "font-size": [/^\d+(?:\.\d+)?(?:px|em|rem|%)$/],
    "text-align": [/^(?:left|right|center|justify)$/]
  }
};

const ALLOWED_CLASSES: sanitizeHtml.IOptions["allowedClasses"] = {
  "*": [/^ql-(?:align|indent|size|font)-[a-z0-9-]+$/]
};

/**
 * Replaces single Google Docs / Quill non-breaking spaces (&nbsp; / \u00A0) between words
 * with regular breakable spaces so Vietnamese syllables never split mid-word or overflow cards,
 * while preserving intentional runs of 2+ leading spaces used for poetry indentation (e.g. lục bát).
 */
export function normalizeInlineNbsp(html: string): string {
  return String(html ?? "")
    .replace(/&nbsp;/gi, "\u00A0")
    .replace(/(<p[^>]*>)\u00A0(<\/p>)/gi, "$1<br>$2")
    .replace(/(?<!\u00A0)\u00A0(?!\u00A0)/g, " ");
}

export function sanitizeRichHtml(value: unknown, maxLength = 40000): string {
  const raw = String(value ?? "").trim().slice(0, maxLength);
  if (!raw) return "";

  const sanitized = sanitizeHtml(raw, {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: {
      p: ["style", "class"],
      div: ["style", "class"],
      span: ["style", "class"],
      h1: ["style", "class"],
      h2: ["style", "class"],
      h3: ["style", "class"],
      h4: ["style", "class"],
      blockquote: ["style", "class"],
      li: ["style", "class"],
      ul: ["class"],
      ol: ["class"]
    },
    allowedStyles: ALLOWED_STYLES,
    allowedClasses: ALLOWED_CLASSES,
    disallowedTagsMode: "discard"
  }).trim();

  return normalizeInlineNbsp(sanitized);
}

export function stripHtmlToText(value: unknown): string {
  return sanitizeHtml(String(value ?? ""), {
    allowedTags: [],
    allowedAttributes: {}
  })
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export interface PlainTextToHtmlOptions {
  /** Force Quill-native per-line <p> + <p><br></p> stanza breaks (ideal for poetry & verse blocks). */
  preserveLineBreaks?: boolean;
}

export function plainTextToSafeHtml(
  text: string,
  options: PlainTextToHtmlOptions = {}
): string {
  const raw = String(text ?? "").replace(/\r\n?/g, "\n");
  // Trim ONLY leading/trailing blank lines so leading indentation on line 1 of a poem is preserved
  const normalized = raw.replace(/^(?:[ \t]*\n)+|(?:\n[ \t]*)+$/g, "");
  if (!normalized.trim()) return "";

  const escapeHtml = (input: string) =>
    input
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const formatLineHtml = (line: string): string => {
    const trimmedRight = line.replace(/[ \t]+$/g, "");
    if (!trimmedRight) return "";
    const expandedTabs = trimmedRight.replace(/\t/g, "    ");
    const leadingMatch = expandedTabs.match(/^( +)/);
    const leadingNbsp = leadingMatch ? "&nbsp;".repeat(leadingMatch[1].length) : "";
    const rest = leadingMatch ? expandedTabs.slice(leadingMatch[1].length) : expandedTabs;
    const escapedRest = escapeHtml(rest).replace(
      / {2,}/g,
      (spaces) => " " + "&nbsp;".repeat(spaces.length - 1)
    );
    return leadingNbsp + escapedRest;
  };

  const blocks = normalized
    .split(/\n[ \t]*\n+/)
    .map((block) => block.replace(/^(?:[ \t]*\n)+|(?:\n[ \t]*)+$/g, ""))
    .filter((block) => block.trim().length > 0);

  if (blocks.length === 0) return "";

  const hasMultiLineBlock = blocks.some((block) => block.includes("\n"));
  const useQuillLineMode = Boolean(options.preserveLineBreaks) || hasMultiLineBlock;

  let html: string;
  if (useQuillLineMode) {
    // Quill-native HTML: each verse line is its own <p>, and stanza gaps are <p><br></p>.
    // Preserves line breaks, stanza breaks, and indentation losslessly across Quill edits.
    html = blocks
      .map((block) =>
        block
          .split("\n")
          .map((line) => {
            const formatted = formatLineHtml(line);
            return formatted ? `<p>${formatted}</p>` : "<p><br></p>";
          })
          .join("")
      )
      .join("<p><br></p>");
  } else {
    html = blocks.map((block) => `<p>${formatLineHtml(block)}</p>`).join("");
  }

  return sanitizeRichHtml(html);
}
