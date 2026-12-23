import { safeLink, validCover } from "@/lib/blog-content"

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
}

function unescapeHtml(value: string) {
  return value
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&amp;", "&")
}

function renderInlineMarkdown(text: string): string {
  let out = escapeHtml(text)
  out = out.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+&quot;([^&]*)&quot;)?\)(?:\{([^}]+)\})?/g, (_m, alt, src, caption, attrs) => {
    const cleanSrc = unescapeHtml(src)
    if (!validCover(cleanSrc)) return alt
    const widthMatch = attrs?.match(/width=(\d+)/)
    const width = widthMatch ? ` data-width="${widthMatch[1]}" style="width:${widthMatch[1]}%;max-width:100%"` : ""
    const cap = caption ? ` data-caption="${escapeHtml(unescapeHtml(caption))}"` : ""
    return `<img src="${escapeHtml(cleanSrc)}" alt="${alt}"${cap}${width} />`
  })
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)(?:\{([^}]+)\})?/g, (_m, label, href, attrs) => {
    const cleanHref = unescapeHtml(href)
    if (!safeLink(cleanHref)) return label
    const blank = attrs?.includes("target=_blank") ? ' target="_blank" rel="noopener noreferrer"' : ""
    return `<a href="${escapeHtml(cleanHref)}"${blank}>${label}</a>`
  })
  out = out.replace(/`([^`]+)`/g, "<code>$1</code>")
  out = out.replace(/==([^=]+)==/g, "<mark>$1</mark>")
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
  out = out.replace(/~~([^~]+)~~/g, "<del>$1</del>")
  out = out.replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>")
  return out
}

export function markdownToHtml(markdown: string): string {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n")
  const out: string[] = []
  let i = 0
  let align = ""

  const wrapAlign = (html: string) =>
    align ? html.replace(/^<([a-z0-9]+)/i, `<$1 style="text-align:${align}" data-align="${align}"`) : html

  while (i < lines.length) {
    const raw = lines[i]
    const trimmed = raw.trim()
    if (!trimmed) {
      i++
      continue
    }
    const alignStart = trimmed.match(/^:::(center|right|left)$/)
    if (alignStart) {
      align = alignStart[1]
      i++
      continue
    }
    if (trimmed === ":::") {
      align = ""
      i++
      continue
    }
    if (/^```/.test(trimmed)) {
      const codeLines: string[] = []
      i++
      while (i < lines.length && !/^```/.test(lines[i].trim())) {
        codeLines.push(lines[i])
        i++
      }
      i++
      out.push(`<pre><code>${escapeHtml(codeLines.join("\n"))}</code></pre>`)
      continue
    }
    if (/^---+$/.test(trimmed)) {
      out.push("<hr />")
      i++
      continue
    }
    const heading = trimmed.match(/^(#{1,6})\s+(.+)$/)
    if (heading) {
      const level = Math.min(6, Math.max(2, heading[1].length))
      out.push(wrapAlign(`<h${level}>${renderInlineMarkdown(heading[2])}</h${level}>`))
      i++
      continue
    }
    if (/^\|.+\|$/.test(trimmed) && i + 1 < lines.length && /^\|[\s:|-]+\|$/.test(lines[i + 1].trim())) {
      const splitRow = (line: string) => line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map(cell => cell.trim())
      const headers = splitRow(trimmed)
      i += 2
      const rows: string[][] = []
      while (i < lines.length && /^\|.+\|$/.test(lines[i].trim())) {
        rows.push(splitRow(lines[i]))
        i++
      }
      out.push(
        `<table><thead><tr>${headers.map(h => `<th>${renderInlineMarkdown(h)}</th>`).join("")}</tr></thead><tbody>${rows
          .map(r => `<tr>${r.map(c => `<td>${renderInlineMarkdown(c)}</td>`).join("")}</tr>`)
          .join("")}</tbody></table>`
      )
      continue
    }
    if (/^>\s?/.test(trimmed)) {
      const qLines: string[] = []
      while (i < lines.length && /^>\s?/.test(lines[i].trim())) {
        qLines.push(lines[i].trim().replace(/^>\s?/, ""))
        i++
      }
      out.push(wrapAlign(`<blockquote>${qLines.map(renderInlineMarkdown).join("<br />")}</blockquote>`))
      continue
    }
    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = []
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(`<li>${renderInlineMarkdown(lines[i].trim().replace(/^[-*]\s+/, ""))}</li>`)
        i++
      }
      out.push(`<ul>${items.join("")}</ul>`)
      continue
    }
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = []
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(`<li>${renderInlineMarkdown(lines[i].trim().replace(/^\d+\.\s+/, ""))}</li>`)
        i++
      }
      out.push(`<ol>${items.join("")}</ol>`)
      continue
    }
    const pLines: string[] = [raw]
    i++
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,6}\s|[-*]\s|\d+\.\s|>\s?|\|.+\||```|---+$|:::)/.test(lines[i].trim())
    ) {
      pLines.push(lines[i])
      i++
    }
    out.push(wrapAlign(`<p>${pLines.map(l => renderInlineMarkdown(l)).join("<br />")}</p>`))
  }
  return out.join("\n")
}

function nodeToInlineMarkdown(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent || ""
  if (node.nodeType !== Node.ELEMENT_NODE) return ""
  const el = node as HTMLElement
  const tag = el.tagName.toLowerCase()
  const inner = [...el.childNodes].map(nodeToInlineMarkdown).join("")
  if (tag === "br") return "\n"
  if (tag === "strong" || tag === "b") return inner ? `**${inner}**` : ""
  if (tag === "em" || tag === "i") return inner ? `*${inner}*` : ""
  if (tag === "s" || tag === "del" || tag === "strike") return inner ? `~~${inner}~~` : ""
  if (tag === "mark") return inner ? `==${inner}==` : ""
  if (tag === "code") return inner ? `\`${inner}\`` : ""
  if (tag === "a") {
    const href = el.getAttribute("href") || ""
    if (!href || !safeLink(href)) return inner
    const blank = el.getAttribute("target") === "_blank" ? "{target=_blank}" : ""
    return `[${inner || href}](${href.replace(/\(/g, "%28").replace(/\)/g, "%29")})${blank}`
  }
  if (tag === "img") {
    const src = el.getAttribute("src") || ""
    if (!validCover(src)) return ""
    const alt = el.getAttribute("alt") ?? ""
    const caption = el.getAttribute("data-caption") || ""
    const width = el.getAttribute("data-width")
    const titlePart = caption ? ` "${caption.replaceAll('"', "'")}"` : ""
    const attrPart = width ? `{width=${width}}` : ""
    return `![${alt}](${src}${titlePart})${attrPart}`
  }
  return inner
}

function blockAlign(el: HTMLElement): string {
  const attr = el.getAttribute("data-align") || el.style.textAlign || ""
  return attr === "center" || attr === "right" ? attr : ""
}

function wrapAlignMd(text: string, align: string) {
  return align ? `:::${align}\n${text}\n:::` : text
}

export function htmlToMarkdown(html: string): string {
  if (typeof DOMParser === "undefined") return ""
  const doc = new DOMParser().parseFromString(html, "text/html")
  const blocks: string[] = []
  for (const child of [...doc.body.childNodes]) {
    if (child.nodeType === Node.TEXT_NODE) {
      const txt = (child.textContent || "").trim()
      if (txt) blocks.push(txt)
      continue
    }
    if (child.nodeType !== Node.ELEMENT_NODE) continue
    const el = child as HTMLElement
    const tag = el.tagName.toLowerCase()
    const align = blockAlign(el)
    if (/^h[1-6]$/.test(tag)) {
      const level = Math.max(2, Number(tag[1]))
      const content = nodeToInlineMarkdown(el).trim()
      if (content) blocks.push(wrapAlignMd(`${"#".repeat(level)} ${content}`, align))
    } else if (tag === "hr") {
      blocks.push("---")
    } else if (tag === "pre") {
      blocks.push(`\`\`\`\n${el.textContent || ""}\n\`\`\``)
    } else if (tag === "blockquote") {
      const lines = nodeToInlineMarkdown(el).split("\n").map(l => `> ${l}`).join("\n")
      blocks.push(wrapAlignMd(lines, align))
    } else if (tag === "ul") {
      const items = [...el.querySelectorAll(":scope > li")].map(li => `- ${nodeToInlineMarkdown(li).trim()}`)
      if (items.length) blocks.push(items.join("\n"))
    } else if (tag === "ol") {
      const items = [...el.querySelectorAll(":scope > li")].map((li, idx) => `${idx + 1}. ${nodeToInlineMarkdown(li).trim()}`)
      if (items.length) blocks.push(items.join("\n"))
    } else if (tag === "table") {
      const rows = [...el.querySelectorAll("tr")].map(tr =>
        [...tr.querySelectorAll("th, td")].map(cell => nodeToInlineMarkdown(cell).replace(/\n/g, " ").trim())
      )
      if (rows.length) {
        const header = rows[0]
        const sep = header.map(() => "---")
        const body = rows.slice(1)
        blocks.push(
          [
            `| ${header.join(" | ")} |`,
            `| ${sep.join(" | ")} |`,
            ...body.map(r => `| ${r.join(" | ")} |`),
          ].join("\n")
        )
      }
    } else if (tag === "img") {
      const md = nodeToInlineMarkdown(el)
      if (md) blocks.push(md)
    } else {
      const content = nodeToInlineMarkdown(el).trim()
      if (content) blocks.push(wrapAlignMd(content, align))
    }
  }
  return blocks.join("\n\n").replace(/\n{3,}/g, "\n\n").trim()
}
