import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"
import { safeLink, slugifyHeading, validCover } from "@/lib/blog-content"

type AlignBlock = { align: "left" | "center" | "right" | ""; body: string }

function parseAlignmentBlocks(markdown: string): AlignBlock[] {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n")
  const blocks: AlignBlock[] = []
  let current: string[] = []
  let align: AlignBlock["align"] = ""

  const flush = () => {
    const body = current.join("\n").trim()
    if (body) blocks.push({ align, body })
    current = []
  }

  for (const line of lines) {
    const trimmed = line.trim()
    const open = trimmed.match(/^:::(left|center|right)$/)
    if (open) {
      flush()
      align = open[1] as AlignBlock["align"]
      continue
    }
    if (trimmed === ":::" && align) {
      flush()
      align = ""
      continue
    }
    current.push(line)
  }
  flush()
  return blocks
}

function preprocessMarkdown(markdown: string) {
  // Turn inline ==highlight== into a safe token link, and preserve {target=_blank} / {width=N}
  return markdown
    .replace(/!\[([^\]]*)\]\(([^)\s]+)(\s+"[^"]*")?\)\{width=(\d{1,3})\}/g, (_m, alt, src, title, w) => {
      const clamped = Math.min(100, Math.max(20, Number(w)))
      return `![${alt}](${src}#alfaw=${clamped}${title || ""})`
    })
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)\{target=_blank\}/g, (_m, label, href) => {
      return `[${label}](${href}#alfatarget=blank)`
    })
    .replace(/==([^=\n]+)==/g, "[`$1`](#alfamark)")
}

function extractText(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node)
  if (Array.isArray(node)) return node.map(extractText).join("")
  if (node && typeof node === "object" && "props" in node) {
    return extractText((node as { props?: { children?: React.ReactNode } }).props?.children)
  }
  return ""
}

function buildLineIdMap(markdown: string): Map<number, string> {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n")
  const map = new Map<number, string>()
  const seen = new Map<string, number>()
  let inCode = false
  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim()
    if (/^```/.test(trimmed)) { inCode = !inCode; continue }
    if (inCode) continue
    const match = trimmed.match(/^(#{1,6})\s+(.+?)\s*#*\s*$/)
    if (!match) continue
    const base = slugifyHeading(match[2].replace(/[`*_~==]/g, ""))
    const count = seen.get(base) || 0
    seen.set(base, count + 1)
    map.set(i + 1, count ? `${base}-${count + 1}` : base)
  }
  return map
}

function renderChunk(chunk: string) {
  const processed = preprocessMarkdown(chunk)
  const lineIds = buildLineIdMap(processed)
  const idFor = (node: { position?: { start?: { line?: number } } } | undefined, children: React.ReactNode) => {
    const line = node?.position?.start?.line
    return (line && lineIds.get(line)) || slugifyHeading(extractText(children))
  }

  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      skipHtml
      components={{
        h1: ({ node, children }) => <h2 id={idFor(node, children)} className="mb-4 mt-10 scroll-mt-28 text-3xl font-semibold leading-tight text-slate-900">{children}</h2>,
        h2: ({ node, children }) => <h2 id={idFor(node, children)} className="mb-4 mt-9 scroll-mt-28 text-2xl font-semibold leading-tight text-slate-900">{children}</h2>,
        h3: ({ node, children }) => <h3 id={idFor(node, children)} className="mb-3 mt-7 scroll-mt-28 text-xl font-semibold text-slate-900">{children}</h3>,
        h4: ({ node, children }) => <h4 id={idFor(node, children)} className="mb-2 mt-6 scroll-mt-28 text-lg font-semibold text-slate-900">{children}</h4>,
        h5: ({ node, children }) => <h5 id={idFor(node, children)} className="mb-2 mt-5 scroll-mt-28 text-base font-semibold text-slate-900">{children}</h5>,
        h6: ({ node, children }) => <h6 id={idFor(node, children)} className="mb-2 mt-5 scroll-mt-28 text-sm font-semibold uppercase tracking-wide text-slate-700">{children}</h6>,
        p: ({ children }) => <p className="my-4 whitespace-pre-wrap">{children}</p>,
        ul: ({ children }) => <ul className="my-4 list-disc space-y-2 pl-6">{children}</ul>,
        ol: ({ children }) => <ol className="my-4 list-decimal space-y-2 pl-6">{children}</ol>,
        blockquote: ({ children }) => <blockquote className="my-6 border-l-4 border-brand bg-brand-soft px-5 py-2 italic text-slate-700">{children}</blockquote>,
        hr: () => <hr className="my-8 border-slate-200" />,
        a: ({ href, children }) => {
          if (href === "#alfamark") {
            const text = extractText(children)
            return <mark className="rounded bg-amber-100 px-1 py-0.5 text-slate-900">{text}</mark>
          }
          if (!href) return <span>{children}</span>
          const isBlank = href.endsWith("#alfatarget=blank")
          const cleanHref = isBlank ? href.slice(0, -"#alfatarget=blank".length) : href
          if (!safeLink(cleanHref)) return <span>{children}</span>
          return (
            <a
              href={cleanHref}
              className="font-medium text-brand underline underline-offset-4 hover:text-brand-hover"
              target={isBlank ? "_blank" : undefined}
              rel={isBlank ? "noopener noreferrer" : undefined}
            >
              {children}
            </a>
          )
        },
        // Images are restricted to the same validated sources accepted by the cover picker.
        img: ({ src, alt, title }) => {
          if (typeof src !== "string") return <span>{alt}</span>
          const widthMatch = src.match(/#alfaw=(\d{1,3})$/)
          const cleanSrc = widthMatch ? src.slice(0, -widthMatch[0].length) : src
          const widthPct = widthMatch ? Math.min(100, Math.max(20, Number(widthMatch[1]))) : undefined
          if (!validCover(cleanSrc)) return <span>{alt}</span>
          return (
            <figure className="my-6" style={widthPct ? { width: `${widthPct}%`, maxWidth: "100%" } : undefined}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={cleanSrc}
                alt={alt || ""}
                loading="lazy"
                decoding="async"
                className="w-full rounded-xl bg-slate-100 object-contain"
              />
              {title && <figcaption className="mt-2 text-center text-xs text-slate-500">{title}</figcaption>}
            </figure>
          )
        },
        pre: ({ children }) => <pre className="my-5 overflow-auto rounded-lg bg-slate-100 p-4 text-sm">{children}</pre>,
        code: ({ children }) => <code className="rounded bg-slate-100 px-1 text-sm">{children}</code>,
        table: ({ children }) => (
          <div className="my-6 overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full min-w-[420px] border-collapse text-left text-sm">{children}</table>
          </div>
        ),
        th: ({ children }) => <th className="border-b border-slate-200 bg-slate-50 p-3 font-semibold text-slate-900">{children}</th>,
        td: ({ children }) => <td className="border-t border-slate-100 p-3">{children}</td>,
      }}
    >
      {processed}
    </ReactMarkdown>
  )
}

export function MarkdownContent({ content }: { content: string }) {
  const blocks = parseAlignmentBlocks(content)
  return (
    <div className="blog-markdown min-w-0 break-words text-base leading-8 text-slate-700">
      {blocks.map((block, index) => (
        <div
          key={index}
          className={block.align === "center" ? "text-center" : block.align === "right" ? "text-right" : undefined}
        >
          {renderChunk(block.body)}
        </div>
      ))}
    </div>
  )
}
