export type ArticleContent = { content?: string; sections: { title: string; text: string }[] }
export type ArticleHeading = { level: number; text: string; id: string }

export function articleContent(post: ArticleContent) {
  return post.content?.trim()
    ? post.content
    : post.sections.map(section => `## ${section.title}\n\n${section.text}`).join("\n\n")
}

export function wordCount(content: string) {
  const plain = stripMarkdown(content)
  return plain ? plain.split(/\s+/).length : 0
}

export function readMinutes(content: string) {
  return Math.max(1, Math.ceil(wordCount(content) / 200))
}

export function safeLink(value: string) {
  return /^(https?:\/\/|mailto:|tel:|\/(?!\/)|#)/i.test(value) && !/[\u0000-\u0020\\]/.test(value)
}

export function validCover(value: string) {
  return /^\/(?!\/)[a-zA-Z0-9/_ .-]+\.(webp|png|jpe?g)$/.test(value) || /^https:\/\/images\.unsplash\.com\//.test(value)
}

export function validCanonical(value: string) {
  if (!value) return true
  try {
    const parsed = new URL(value)
    return parsed.protocol === "https:" && !parsed.search && !parsed.hash
  } catch {
    return false
  }
}

export function slugifyHeading(text: string) {
  return text
    .toLowerCase()
    .replace(/<[^>]+>/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80) || "section"
}

export function extractHeadings(markdown: string): ArticleHeading[] {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n")
  const headings: ArticleHeading[] = []
  const seen = new Map<string, number>()
  let inCode = false
  for (const line of lines) {
    if (/^```/.test(line.trim())) {
      inCode = !inCode
      continue
    }
    if (inCode) continue
    const match = line.match(/^(#{2,6})\s+(.+?)\s*#*\s*$/)
    if (!match) continue
    const text = stripMarkdown(match[2]).trim()
    if (!text) continue
    const base = slugifyHeading(text)
    const count = seen.get(base) || 0
    seen.set(base, count + 1)
    headings.push({
      level: match[1].length,
      text,
      id: count ? `${base}-${count + 1}` : base,
    })
  }
  return headings
}

export function stripMarkdown(input: string) {
  return input
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/:::(?:left|center|right)\s*/g, "")
    .replace(/:::/g, "")
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)(?:\{[^}]*\})?/g, "$1")
    .replace(/==([^=]+)==/g, "$1")
    .replace(/[`*_~>#|]/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

export function formatBrandTitle(seoTitle: string | undefined, fallbackTitle: string) {
  const raw = (seoTitle || "").trim()
  if (raw) {
    return /alfa\s*gulf/i.test(raw) ? raw : `${raw} | Alfa Gulf`
  }
  const base = fallbackTitle.trim()
  return /alfa\s*gulf/i.test(base) ? base : `${base} | Alfa Gulf`
}

export function sanitizeMetaDescription(seoDescription: string | undefined, excerpt: string) {
  const raw = (seoDescription || excerpt || "").trim()
  return stripMarkdown(raw).replace(/\s+/g, " ").trim()
}
