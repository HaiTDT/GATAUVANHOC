export interface ArticleTocItem {
  id: string;
  text: string;
  level: 2 | 3;
}

export interface ProcessedArticle {
  html: string;
  toc: ArticleTocItem[];
  readingMinutes: number;
  wordCount: number;
}

function decodeBasicEntities(text: string): string {
  return text
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'");
}

function slugifyHeading(text: string, fallbackIndex: number): string {
  const base = text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 48);
  return base ? `muc-${base}` : `muc-${fallbackIndex}`;
}

/**
 * Prepares rich HTML content for editorial article display:
 * - Normalizes mid-sentence non-breaking spaces without breaking poem leading indents
 * - Injects stable anchor IDs into <h2> and <h3> tags for Table of Contents navigation
 * - Computes word count and estimated Vietnamese reading duration (~220 words/min)
 */
export function processArticleHtml(rawHtml?: string | null): ProcessedArticle {
  const source = String(rawHtml || "");
  if (!source.trim()) {
    return { html: "", toc: [], readingMinutes: 1, wordCount: 0 };
  }

  // Replace inline &nbsp; between words so lines wrap naturally, while keeping leading indent runs
  const cleaned = source.replace(/(?<=\S)(?:&nbsp;|\u00A0)(?=\S)/g, " ");

  const toc: ArticleTocItem[] = [];
  const usedIds = new Map<string, number>();

  const html = cleaned.replace(
    /<h([23])([^>]*)>([\s\S]*?)<\/h\1>/gi,
    (fullMatch, levelRaw: string, attrs: string, inner: string) => {
      const level = Number(levelRaw) as 2 | 3;
      const plainText = decodeBasicEntities(inner.replace(/<[^>]+>/g, ""))
        .replace(/\s+/g, " ")
        .trim();

      if (!plainText) return fullMatch;

      const existingIdMatch = attrs.match(/\bid\s*=\s*["']([^"']+)["']/i);
      let id = existingIdMatch ? existingIdMatch[1] : slugifyHeading(plainText, toc.length + 1);

      const seen = usedIds.get(id) || 0;
      usedIds.set(id, seen + 1);
      if (seen > 0) {
        id = `${id}-${seen + 1}`;
      }

      toc.push({ id, text: plainText, level });

      if (existingIdMatch) {
        return `<h${level}${attrs}>${inner}</h${level}>`;
      }
      return `<h${level}${attrs} id="${id}">${inner}</h${level}>`;
    }
  );

  const plainBody = decodeBasicEntities(cleaned.replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
  const wordCount = plainBody ? plainBody.split(" ").length : 0;
  const readingMinutes = Math.max(1, Math.round(wordCount / 220));

  return { html, toc, readingMinutes, wordCount };
}

export function cleanPlainExcerpt(text?: string | null): string {
  return String(text || "")
    .replace(/&nbsp;|\u00A0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Cleans Google Docs / Word / Quill inline non-breaking spaces (&nbsp; / \u00A0) between words
 * so Vietnamese words wrap naturally at word boundaries instead of splitting mid-word or overflowing,
 * while preserving intentional leading multi-space indentation in poems (e.g. thơ lục bát).
 */
export function normalizeExamRichHtml(html?: string | null): string {
  if (!html) return "";
  return String(html)
    .replace(/&nbsp;/gi, "\u00A0")
    .replace(/(<p[^>]*>)\u00A0(<\/p>)/gi, "$1<br>$2")
    .replace(/(?<!\u00A0)\u00A0(?!\u00A0)/g, " ");
}
