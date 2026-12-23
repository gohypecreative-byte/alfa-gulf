import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"
import { safeLink, validCover } from "@/lib/blog-content"

export function MarkdownContent({ content }: { content: string }) {
  return <div className="blog-markdown min-w-0 break-words text-base leading-8 text-slate-700"><ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml components={{
    h1: ({ children }) => <h2 className="mb-4 mt-10 text-3xl font-semibold leading-tight text-slate-900">{children}</h2>,
    h2: ({ children }) => <h2 className="mb-4 mt-8 text-2xl font-semibold leading-tight text-slate-900">{children}</h2>,
    h3: ({ children }) => <h3 className="mb-3 mt-7 text-xl font-semibold text-slate-900">{children}</h3>,
    p: ({ children }) => <p className="my-4 whitespace-pre-wrap">{children}</p>,
    ul: ({ children }) => <ul className="my-4 list-disc space-y-2 pl-6">{children}</ul>,
    ol: ({ children }) => <ol className="my-4 list-decimal space-y-2 pl-6">{children}</ol>,
    blockquote: ({ children }) => <blockquote className="my-6 border-l-4 border-brand bg-brand-soft px-5 py-1 italic">{children}</blockquote>,
    hr: () => <hr className="my-8 border-slate-200" />,
    a: ({ href, children }) => href && safeLink(href) ? <a href={href} className="font-medium text-brand underline underline-offset-4" rel="noopener noreferrer">{children}</a> : <span>{children}</span>,
    // Images are restricted to the same sources accepted by the cover picker.
    // eslint-disable-next-line @next/next/no-img-element
    img: ({ src, alt }) => typeof src === "string" && validCover(src) ? <img src={src} alt={alt || ""} loading="lazy" className="my-6 max-h-[600px] max-w-full rounded-xl object-contain" /> : <span>{alt}</span>,
    pre: ({ children }) => <pre className="my-5 overflow-auto rounded-lg bg-slate-100 p-4 text-sm">{children}</pre>,
    code: ({ children }) => <code className="rounded bg-slate-100 px-1 text-sm">{children}</code>,
    table: ({ children }) => <div className="my-6 overflow-x-auto"><table className="w-full border-collapse text-left text-sm">{children}</table></div>,
    th: ({ children }) => <th className="border border-slate-200 bg-slate-50 p-3">{children}</th>,
    td: ({ children }) => <td className="border border-slate-200 p-3">{children}</td>,
  }}>{content}</ReactMarkdown></div>
}
