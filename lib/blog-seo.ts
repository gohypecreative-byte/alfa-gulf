import { stripMarkdown, wordCount } from "@/lib/blog-content"

export type SeoCheck = {
  id: string
  label: string
  passed: boolean
  severity: "pass" | "warn" | "info"
  detail: string
  points: number
  maxPoints: number
}

export type SeoInput = {
  title: string
  slug: string
  excerpt: string
  content: string
  seoTitle?: string
  seoDescription?: string
  primaryKeyword?: string
  secondaryKeywords?: string[]
  image?: string
  alt?: string
  imageDecorative?: boolean
  faqCount?: number
  noindex?: boolean
}

export type SeoReport = {
  score: number
  checks: SeoCheck[]
  readability: { avgSentenceWords: number; sentences: number; words: number }
}

function keywordWords(value: string) {
  return stripMarkdown(value).normalize("NFKC").toLowerCase().match(/[\p{L}\p{N}]+/gu) || []
}

// Match whole words in order, allowing short connecting words in natural copy.
function keywordOccurrences(value: string, keyword: string[]) {
  if (!keyword.length) return 0
  const words = keywordWords(value)
  const connectors = new Set(["in", "of", "the", "a", "an", "for", "to", "and", "on", "at"])
  let count = 0
  for (let start = 0; start < words.length; start++) {
    if (words[start] !== keyword[0]) continue
    let cursor = start + 1
    let matched = 1
    while (matched < keyword.length) {
      let skipped = 0
      while (words[cursor] !== keyword[matched] && connectors.has(words[cursor]) && skipped < 2) {
        cursor++
        skipped++
      }
      if (words[cursor] !== keyword[matched]) break
      cursor++
      matched++
    }
    if (matched === keyword.length) {
      count++
      start = cursor - 1
    }
  }
  return count
}

function openingParagraph(content: string) {
  return content
    .replace(/\r\n?/g, "\n")
    .replace(/```[\s\S]*?```|~~~[\s\S]*?~~~/g, "")
    .split(/\n\s*\n/)
    .map(block => block.replace(/^\s*#{1,6}\s+.*$/gm, "").trim())
    .find(block => stripMarkdown(block) && !/^(?:!\[|---+$|\*\*\*+$|:::)/.test(block)) || ""
}

export function evaluateBlogSeo(input: SeoInput): SeoReport {
  const title = (input.seoTitle || input.title || "").trim()
  const description = stripMarkdown(input.seoDescription || input.excerpt || "")
  const plainBody = stripMarkdown(input.content || "")
  const words = wordCount(input.content || "")
  const sentences = plainBody.split(/[.!?]+/).map(s => s.trim()).filter(Boolean)
  const avgSentenceWords = sentences.length ? Math.round(words / sentences.length) : 0
  const keyword = keywordWords(input.primaryKeyword || "")
  const firstParagraph = openingParagraph(input.content || "")
  const headingLines = (input.content || "").match(/^#{2,6}\s+.+$/gm) || []
  const internalLinks = (input.content || "").match(/\]\((\/(?!\/)|https:\/\/alfa-gulf\.com)/gi) || []

  const checks: SeoCheck[] = []

  // Title length (50–60 guide)
  const titleOk = title.length >= 45 && title.length <= 65
  const titleIdeal = title.length >= 50 && title.length <= 60
  checks.push({
    id: "title-length",
    label: "SEO title length",
    passed: titleOk,
    severity: titleIdeal ? "pass" : title.length > 0 && title.length <= 70 ? "warn" : "warn",
    detail: title.length === 0
      ? "Add a descriptive title."
      : `${title.length} characters (guide: 50–60 characters).`,
    points: titleIdeal ? 12 : titleOk ? 9 : title.length > 0 ? 4 : 0,
    maxPoints: 12,
  })

  // Description length (150–160 guide)
  const descOk = description.length >= 120 && description.length <= 165
  const descIdeal = description.length >= 150 && description.length <= 160
  checks.push({
    id: "meta-description",
    label: "Meta description length",
    passed: descOk,
    severity: descIdeal ? "pass" : description.length >= 120 ? "warn" : "warn",
    detail: description.length === 0
      ? "Add a unique summary for search snippets."
      : `${description.length} characters (guide: 150–160 characters).`,
    points: descIdeal ? 12 : descOk ? 9 : description.length > 0 ? 4 : 0,
    maxPoints: 12,
  })

  // Keyword checks (advisory)
  if (keyword.length) {
    const inTitle = keywordOccurrences(input.seoTitle || "", keyword) > 0 || keywordOccurrences(input.title || "", keyword) > 0
    const inSlug = keywordOccurrences(input.slug || "", keyword) > 0
    const inIntro = keywordOccurrences(firstParagraph, keyword) > 0 || keywordOccurrences(input.excerpt || "", keyword) > 0
    const bodyMatches = keywordOccurrences(plainBody, keyword)
    checks.push({
      id: "keyword-title",
      label: "Primary keyword in title",
      passed: inTitle,
      severity: inTitle ? "pass" : "warn",
      detail: inTitle ? `Found "${input.primaryKeyword}" in the title.` : `Consider using "${input.primaryKeyword}" naturally in the headline or SEO title.`,
      points: inTitle ? 12 : 0,
      maxPoints: 12,
    })
    checks.push({
      id: "keyword-slug",
      label: "Primary keyword in URL slug",
      passed: inSlug,
      severity: inSlug ? "pass" : "info",
      detail: inSlug ? "Slug reflects the primary topic." : "Only change existing slugs if necessary (a permanent redirect will be created).",
      points: inSlug ? 6 : 0,
      maxPoints: 6,
    })
    checks.push({
      id: "keyword-intro",
      label: "Primary keyword in intro / excerpt",
      passed: inIntro,
      severity: inIntro ? "pass" : "warn",
      detail: inIntro ? "Primary topic appears early in the article." : "Mention the primary topic in the excerpt or opening paragraph.",
      points: inIntro ? 8 : 0,
      maxPoints: 8,
    })
    checks.push({
      id: "keyword-body",
      label: "Primary keyword in body copy",
      passed: bodyMatches >= 2,
      severity: bodyMatches >= 2 ? "pass" : "info",
      detail: bodyMatches > 0 ? `Appears ${bodyMatches} time(s) in article text.` : "Include the topic naturally in the body copy.",
      points: bodyMatches >= 2 ? 6 : bodyMatches === 1 ? 3 : 0,
      maxPoints: 6,
    })
  } else {
    checks.push({
      id: "keyword-missing",
      label: "Primary keyword set",
      passed: false,
      severity: "info",
      detail: "Set a primary keyword to enable keyword placement checks (advisory).",
      points: 0,
      maxPoints: 32,
    })
  }

  // Structure / headings
  checks.push({
    id: "headings",
    label: "Subheadings (H2–H6)",
    passed: headingLines.length >= 2,
    severity: headingLines.length >= 2 ? "pass" : "warn",
    detail: headingLines.length >= 2 ? `${headingLines.length} structured subheadings found.` : "Add at least two H2/H3 subheadings to break up the article.",
    points: headingLines.length >= 2 ? 10 : headingLines.length === 1 ? 5 : 0,
    maxPoints: 10,
  })

  // Word count
  checks.push({
    id: "word-count",
    label: "Article depth",
    passed: words >= 300,
    severity: words >= 300 ? "pass" : "info",
    detail: `${words} words${words < 300 ? " (consider expanding to 300+ words for guides)" : ""}.`,
    points: words >= 500 ? 10 : words >= 300 ? 8 : words >= 120 ? 4 : 0,
    maxPoints: 10,
  })

  // Internal links
  checks.push({
    id: "internal-links",
    label: "Internal links",
    passed: internalLinks.length >= 1,
    severity: internalLinks.length >= 1 ? "pass" : "warn",
    detail: internalLinks.length >= 1 ? `${internalLinks.length} internal link(s) found.` : "Link to relevant Alfa Gulf services or related articles.",
    points: internalLinks.length >= 2 ? 8 : internalLinks.length === 1 ? 6 : 0,
    maxPoints: 8,
  })

  // Image accessibility
  const imgOk = Boolean(input.image) && (Boolean(input.imageDecorative) || Boolean((input.alt || "").trim()))
  checks.push({
    id: "image-alt",
    label: "Cover image accessibility",
    passed: imgOk,
    severity: imgOk ? "pass" : "warn",
    detail: imgOk
      ? input.imageDecorative
        ? "Cover marked as decorative (empty alt)."
        : "Cover image has descriptive alt text."
      : "Add a cover image with alt text (or mark as decorative).",
    points: imgOk ? 8 : 0,
    maxPoints: 8,
  })

  // Readability
  const readableOk = words === 0 ? false : avgSentenceWords <= 24
  checks.push({
    id: "readability",
    label: "Readability (sentence length)",
    passed: readableOk,
    severity: readableOk ? "pass" : "info",
    detail: words === 0 ? "Write content to measure readability." : `Average ~${avgSentenceWords} words per sentence (guide: ≤ 24).`,
    points: readableOk ? 4 : words > 0 ? 2 : 0,
    maxPoints: 4,
  })

  // FAQ
  const faqOk = (input.faqCount || 0) > 0
  checks.push({
    id: "faq",
    label: "FAQ block",
    passed: faqOk,
    severity: faqOk ? "pass" : "info",
    detail: faqOk ? `${input.faqCount} FAQ item(s) added.` : "Optional: add FAQs for readers and structured FAQ markup.",
    points: faqOk ? 4 : 0,
    maxPoints: 4,
  })

  const earned = checks.reduce((sum, c) => sum + c.points, 0)
  const possible = checks.reduce((sum, c) => sum + c.maxPoints, 0)
  return {
    score: possible ? Math.round((earned / possible) * 100) : 0,
    checks,
    readability: { avgSentenceWords, sentences: sentences.length, words },
  }
}
