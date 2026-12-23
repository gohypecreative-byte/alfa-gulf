"use client"

/* eslint-disable @next/next/no-img-element -- Covers and inline previews use validated sources. */
import Link from "next/link"
import { useActionState, useEffect, useMemo, useRef, useState } from "react"
import {
  AlignCenter, AlignLeft, AlignRight, ArrowLeft, CalendarClock, CheckCircle2,
  Eye, FileText, BookOpen, History, Highlighter, ImagePlus, Link2, Monitor,
  Plus, RotateCcw, Search, Smartphone, Sparkles, Tags, Trash2, Upload, X, AlertTriangle, Info,
} from "lucide-react"
import { saveArticle } from "@/app/admin/actions"
import {
  articleContent, extractHeadings, formatBrandTitle, readMinutes,
  sanitizeMetaDescription, validCanonical, validCover, wordCount,
} from "@/lib/blog-content"
import { evaluateBlogSeo } from "@/lib/blog-seo"
import { getInternalLinkOptions, SERVICE_LINK_OPTIONS, suggestInternalLinks } from "@/lib/blog-links"
import { htmlToMarkdown, markdownToHtml } from "@/lib/blog-html"
import { MarkdownContent } from "@/components/blog/markdown-content"
import { LinkInsertModal, MediaLibraryModal } from "@/components/blog/editor-modals"
import type { BlogFaqItem, BlogPost } from "@/data/blog"

export type EditorRevision = {
  id: string
  snapshot: Record<string, unknown>
  createdBy: string
  createdAt: string
}

export type OtherArticleMeta = {
  slug: string
  title: string
  category: string
  seoTitle: string
  seoDescription: string
  excerpt: string
}

const input = "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-normal outline-none focus:border-brand focus:ring-2 focus:ring-brand/10"
const card = "rounded-2xl border border-slate-200 bg-white shadow-sm"
const button = "rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium hover:bg-brand-soft focus-visible:outline-2 focus-visible:outline-brand"
const suggestions = ["Construction", "Technology", "Materials", "Project guides", "Company news"]
const slugify = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 150)

const ASPECTS = [
  { key: "aspect-[3/2]", label: "3:2 (Card)" },
  { key: "aspect-[16/9]", label: "16:9 (Article)" },
  { key: "aspect-[16/10]", label: "16:10" },
  { key: "aspect-[4/3]", label: "4:3" },
] as const

export function ArticleEditor({
  post,
  revisions = [],
  otherArticles = [],
}: {
  post?: BlogPost
  revisions?: EditorRevision[]
  otherArticles?: OtherArticleMeta[]
}) {
  const [state, action, pending] = useActionState(saveArticle, { error: "" })
  const formRef = useRef<HTMLFormElement>(null)
  const intentRef = useRef<HTMLInputElement>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const textarea = useRef<HTMLTextAreaElement>(null)
  const visualRef = useRef<HTMLDivElement>(null)
  const preview = useRef<HTMLDialogElement>(null)
  const revisionsDialog = useRef<HTMLDialogElement>(null)

  const [title, setTitle] = useState(post?.title || "")
  const [slug, setSlug] = useState(post?.slug || "")
  const [slugEdited, setSlugEdited] = useState(Boolean(post))
  const [excerpt, setExcerpt] = useState(post?.excerpt || "")
  const [content, setContent] = useState(post ? articleContent(post) : "")
  const [category, setCategory] = useState(post?.category || "Construction")
  const [tags, setTags] = useState<string[]>(post?.tags || [])
  const [tagInput, setTagInput] = useState("")
  const [image, setImage] = useState(post?.image || "")
  const [alt, setAlt] = useState(post?.alt || "")
  const [imageCaption, setImageCaption] = useState(post?.imageCaption || "")
  const [imageDecorative, setImageDecorative] = useState(Boolean(post?.imageDecorative))
  const [coverAspect, setCoverAspect] = useState<(typeof ASPECTS)[number]["key"]>("aspect-[16/9]")

  const [published, setPublished] = useState(Boolean(post?.published))
  const [date, setDate] = useState(post?.publishedAt ? new Date(post.publishedAt).toISOString().slice(0, 16) : "")
  const [authorName, setAuthorName] = useState(post?.authorName || "Alfa Gulf Editorial Team")
  const [authorRole, setAuthorRole] = useState(post?.authorRole || "Construction & IT Specialists")

  const [primaryKeyword, setPrimaryKeyword] = useState(post?.primaryKeyword || "")
  const [secondaryKeywords, setSecondaryKeywords] = useState<string[]>(post?.secondaryKeywords || [])
  const [secKwInput, setSecKwInput] = useState("")
  const [seoTitle, setSeoTitle] = useState(post?.seoTitle || "")
  const [seoDescription, setSeoDescription] = useState(post?.seoDescription || "")
  const [canonicalUrl, setCanonicalUrl] = useState(post?.canonicalUrl || "")
  const [noindex, setNoindex] = useState(Boolean(post?.noindex))
  const [ogTitle, setOgTitle] = useState(post?.ogTitle || "")
  const [ogDescription, setOgDescription] = useState(post?.ogDescription || "")
  const [ogImage, setOgImage] = useState(post?.ogImage || "")
  const [twitterTitle, setTwitterTitle] = useState(post?.twitterTitle || "")
  const [twitterDescription, setTwitterDescription] = useState(post?.twitterDescription || "")

  const [faq, setFaq] = useState<BlogFaqItem[]>(Array.isArray(post?.faq) ? post.faq : [])
  const [relatedServices, setRelatedServices] = useState<string[]>(post?.relatedServices || [])
  const [ctaLabel, setCtaLabel] = useState(post?.ctaLabel || "")
  const [ctaHref, setCtaHref] = useState(post?.ctaHref || "")
  const [showToc, setShowToc] = useState(Boolean(post?.showToc))

  const [mode, setMode] = useState<"visual" | "split" | "write" | "preview">("split")
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">("desktop")
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState("")
  const [uploadSuccess, setUploadSuccess] = useState(false)
  const [tagError, setTagError] = useState("")
  const [dragging, setDragging] = useState(false)
  const [mediaModal, setMediaModal] = useState<"cover" | "inline" | null>(null)
  const [linkOpen, setLinkOpen] = useState(false)
  const [linkInitialText, setLinkInitialText] = useState("")
  const [autosavedFingerprint, setAutosavedFingerprint] = useState("")
  const [recoverable, setRecoverable] = useState<Record<string, unknown> | null>(null)
  const [submitIntent, setSubmitIntent] = useState<"draft" | "schedule" | "publish">(
    post?.published ? (post.publishedAt && new Date(post.publishedAt) > new Date() ? "schedule" : "publish") : "draft"
  )

  const autosaveKey = `alfagulf-blog-autosave:${post?.slug || "new"}`

  const draftSnapshot = useMemo(
    () => ({
      title, slug, excerpt, content, category, tags, image, alt, imageCaption, imageDecorative,
      date, authorName, authorRole, primaryKeyword, secondaryKeywords, seoTitle, seoDescription,
      canonicalUrl, noindex, ogTitle, ogDescription, ogImage, twitterTitle, twitterDescription,
      faq, relatedServices, ctaLabel, ctaHref, showToc,
    }),
    [
      title, slug, excerpt, content, category, tags, image, alt, imageCaption, imageDecorative,
      date, authorName, authorRole, primaryKeyword, secondaryKeywords, seoTitle, seoDescription,
      canonicalUrl, noindex, ogTitle, ogDescription, ogImage, twitterTitle, twitterDescription,
      faq, relatedServices, ctaLabel, ctaHref, showToc,
    ]
  )
  const fingerprint = JSON.stringify(draftSnapshot)
  const [initial] = useState(fingerprint)
  const dirty = fingerprint !== initial

  // Check localStorage for recoverable autosave once on mount (deferred to avoid sync setState in effect)
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const saved = localStorage.getItem(autosaveKey)
        if (saved) {
          const parsed = JSON.parse(saved)
          if (parsed && JSON.stringify(parsed) !== initial) {
            setRecoverable(parsed)
          }
        }
      } catch {
        // Ignore storage access errors
      }
    }, 0)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autosaveKey])

  // Debounced autosave to localStorage
  useEffect(() => {
    if (!dirty || pending) return
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(autosaveKey, fingerprint)
        setAutosavedFingerprint(fingerprint)
      } catch {
        // Ignore quota errors
      }
    }, 800)
    return () => clearTimeout(timer)
  }, [dirty, pending, fingerprint, autosaveKey])

  const autosaveStatus = !dirty ? "idle" : autosavedFingerprint === fingerprint ? "saved" : "dirty"

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => { if (dirty && !pending) event.preventDefault() }
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [dirty, pending])

  // Sync Markdown into visual contentEditable when switching TO visual mode
  useEffect(() => {
    if (mode === "visual" && visualRef.current) {
      visualRef.current.innerHTML = markdownToHtml(content)
    }
    // Only re-seed HTML when mode switches to visual
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode])

  function switchMode(next: "visual" | "split" | "write" | "preview") {
    if (mode === "visual" && visualRef.current) {
      setContent(htmlToMarkdown(visualRef.current.innerHTML))
    }
    setMode(next)
  }

  function syncFromVisual() {
    if (visualRef.current) {
      setContent(htmlToMarkdown(visualRef.current.innerHTML))
    }
  }

  function applySnapshot(snap: Record<string, unknown>) {
    if (typeof snap.title === "string") setTitle(snap.title)
    if (typeof snap.slug === "string" && !post) setSlug(snap.slug)
    if (typeof snap.excerpt === "string") setExcerpt(snap.excerpt)
    if (typeof snap.content === "string") {
      setContent(snap.content)
      if (mode === "visual" && visualRef.current) {
        visualRef.current.innerHTML = markdownToHtml(snap.content)
      }
    }
    if (typeof snap.category === "string") setCategory(snap.category)
    if (Array.isArray(snap.tags)) setTags(snap.tags.map(String))
    if (typeof snap.image === "string") setImage(snap.image)
    if (typeof snap.alt === "string") setAlt(snap.alt)
    if (typeof snap.imageCaption === "string") setImageCaption(snap.imageCaption)
    if (typeof snap.imageDecorative === "boolean") setImageDecorative(snap.imageDecorative)
    if (typeof snap.publishedAt === "string") setDate(snap.publishedAt.slice(0, 16))
    else if (typeof snap.date === "string") setDate(snap.date.slice(0, 16))
    if (typeof snap.authorName === "string") setAuthorName(snap.authorName)
    if (typeof snap.authorRole === "string") setAuthorRole(snap.authorRole)
    if (typeof snap.primaryKeyword === "string") setPrimaryKeyword(snap.primaryKeyword)
    if (Array.isArray(snap.secondaryKeywords)) setSecondaryKeywords(snap.secondaryKeywords.map(String))
    if (typeof snap.seoTitle === "string") setSeoTitle(snap.seoTitle)
    if (typeof snap.seoDescription === "string") setSeoDescription(snap.seoDescription)
    if (typeof snap.canonicalUrl === "string") setCanonicalUrl(snap.canonicalUrl)
    if (typeof snap.noindex === "boolean") setNoindex(snap.noindex)
    if (typeof snap.ogTitle === "string") setOgTitle(snap.ogTitle)
    if (typeof snap.ogDescription === "string") setOgDescription(snap.ogDescription)
    if (typeof snap.ogImage === "string") setOgImage(snap.ogImage)
    if (typeof snap.twitterTitle === "string") setTwitterTitle(snap.twitterTitle)
    if (typeof snap.twitterDescription === "string") setTwitterDescription(snap.twitterDescription)
    if (Array.isArray(snap.faq)) setFaq(snap.faq as BlogFaqItem[])
    if (Array.isArray(snap.relatedServices)) setRelatedServices(snap.relatedServices.map(String))
    if (typeof snap.ctaLabel === "string") setCtaLabel(snap.ctaLabel)
    if (typeof snap.ctaHref === "string") setCtaHref(snap.ctaHref)
    if (typeof snap.showToc === "boolean") setShowToc(snap.showToc)
    if (typeof snap.published === "boolean") setPublished(snap.published)
  }

  function insertMarkdown(insertion: string) {
    if (mode === "visual" && visualRef.current) {
      visualRef.current.focus()
      document.execCommand("insertHTML", false, markdownToHtml(insertion))
      syncFromVisual()
      return
    }
    const area = textarea.current
    const start = area?.selectionStart ?? content.length
    const end = area?.selectionEnd ?? start
    const next = content.slice(0, start) + insertion + content.slice(end)
    setContent(next)
    if (mode === "preview") setMode("split")
    requestAnimationFrame(() => {
      textarea.current?.focus()
      textarea.current?.setSelectionRange(start + insertion.length, start + insertion.length)
    })
  }

  function format(prefix: string, suffix = "", line = false) {
    if (mode === "visual" && visualRef.current) {
      visualRef.current.focus()
      if (prefix === "**") document.execCommand("bold")
      else if (prefix === "*") document.execCommand("italic")
      else if (prefix === "~~") document.execCommand("strikeThrough")
      else if (prefix === "==") {
        const sel = window.getSelection()?.toString() || "highlighted text"
        document.execCommand("insertHTML", false, `<mark>${sel}</mark>`)
      } else if (/^#{2,6}\s$/.test(prefix)) {
        document.execCommand("formatBlock", false, `h${prefix.trim().length}`)
      } else if (prefix === "- ") document.execCommand("insertUnorderedList")
      else if (prefix === "1. ") document.execCommand("insertOrderedList")
      else if (prefix === "> ") document.execCommand("formatBlock", false, "blockquote")
      else if (prefix === "`") {
        const sel = window.getSelection()?.toString() || "code"
        document.execCommand("insertHTML", false, `<code>${sel}</code>`)
      }
      syncFromVisual()
      return
    }
    const area = textarea.current
    const start = area?.selectionStart ?? content.length
    const end = area?.selectionEnd ?? start
    const selected = content.slice(start, end)
    const insertion = line
      ? (start > 0 && content[start - 1] !== "\n" ? "\n" : "") +
        (selected || "Text").split("\n").map((text, index) => `${prefix === "1. " ? `${index + 1}. ` : prefix}${text}`).join("\n")
      : prefix + (selected || (prefix.startsWith("\n") ? "" : "text")) + suffix
    setContent(content.slice(0, start) + insertion + content.slice(end))
    if (mode === "preview") setMode("split")
    requestAnimationFrame(() => {
      textarea.current?.focus()
      textarea.current?.setSelectionRange(start + insertion.length, start + insertion.length)
    })
  }

  function applyAlign(align: "left" | "center" | "right") {
    if (mode === "visual" && visualRef.current) {
      visualRef.current.focus()
      const cmd = align === "center" ? "justifyCenter" : align === "right" ? "justifyRight" : "justifyLeft"
      document.execCommand(cmd)
      const sel = window.getSelection()
      const block = sel?.anchorNode?.nodeType === Node.ELEMENT_NODE
        ? (sel.anchorNode as HTMLElement).closest("p,h2,h3,h4,h5,h6,blockquote")
        : sel?.anchorNode?.parentElement?.closest("p,h2,h3,h4,h5,h6,blockquote")
      if (block) {
        if (align === "left") block.removeAttribute("data-align")
        else block.setAttribute("data-align", align)
      }
      syncFromVisual()
      return
    }
    const area = textarea.current
    const start = area?.selectionStart ?? content.length
    const end = area?.selectionEnd ?? start
    const selected = content.slice(start, end) || "Aligned text"
    const insertion = align === "left" ? selected : `\n:::${align}\n${selected}\n:::\n`
    setContent(content.slice(0, start) + insertion + content.slice(end))
  }

  function openLinkDialog() {
    if (mode === "visual") {
      setLinkInitialText(window.getSelection()?.toString() || "")
    } else if (textarea.current) {
      const { selectionStart, selectionEnd } = textarea.current
      setLinkInitialText(content.slice(selectionStart, selectionEnd))
    } else {
      setLinkInitialText("")
    }
    setLinkOpen(true)
  }

  function handleInsertLink({ text, href, newTab }: { text: string; href: string; newTab: boolean }) {
    const safeHref = href.replace(/\(/g, "%28").replace(/\)/g, "%29")
    const md = `[${text}](${safeHref})${newTab ? "{target=_blank}" : ""}`
    if (mode === "visual" && visualRef.current) {
      visualRef.current.focus()
      const attrs = newTab ? ' target="_blank" rel="noopener noreferrer"' : ""
      document.execCommand("insertHTML", false, `<a href="${safeHref}"${attrs}>${text}</a>`)
      syncFromVisual()
      return
    }
    const area = textarea.current
    const start = area?.selectionStart ?? content.length
    const end = area?.selectionEnd ?? start
    setContent(content.slice(0, start) + md + content.slice(end))
    if (mode === "preview") setMode("split")
  }

  function handleMediaSelect({ url, alt: imgAlt, caption, decorative, widthPct }: { url: string; alt: string; caption: string; decorative: boolean; widthPct: number }) {
    if (mediaModal === "cover") {
      setImage(url)
      setAlt(decorative ? "" : imgAlt)
      setImageCaption(caption)
      setImageDecorative(decorative)
      setUploadSuccess(true)
      return
    }
    const safeAlt = decorative ? "" : imgAlt
    const capPart = caption ? ` "${caption.replaceAll('"', "'")}"` : ""
    const widthPart = widthPct < 100 ? `{width=${widthPct}}` : ""
    insertMarkdown(`\n\n![${safeAlt}](${url}${capPart})${widthPart}\n\n`)
  }

  function addTags() {
    const added = [...new Set([...tags, ...tagInput.split(",").map(tag => tag.trim()).filter(Boolean)])]
    if (added.length > 15 || added.some(tag => tag.length > 40)) {
      setTagError("Use up to 15 tags of 40 characters each.")
      return
    }
    setTags(added)
    setTagInput("")
    setTagError("")
  }

  function addSecondaryKeywords() {
    const added = [...new Set([...secondaryKeywords, ...secKwInput.split(",").map(k => k.trim()).filter(Boolean)])]
    if (added.length > 15) return
    setSecondaryKeywords(added)
    setSecKwInput("")
  }

  async function uploadCover(file?: File) {
    if (!file) return
    if (file.size > 5 * 1024 * 1024 || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setUploadError("Choose a JPG, PNG or WebP smaller than 5 MB.")
      setUploadSuccess(false)
      return
    }
    setUploading(true)
    setUploadError("")
    setUploadSuccess(false)
    try {
      const response = await fetch("/api/admin/blog-image", {
        method: "POST",
        headers: {
          "Content-Type": file.type,
          "x-file-name": encodeURIComponent(file.name),
          "x-image-alt": encodeURIComponent(alt),
          "x-image-caption": encodeURIComponent(imageCaption),
          "x-image-decorative": String(imageDecorative),
        },
        body: file,
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || "Upload failed.")
      setImage(result.url)
      setUploadSuccess(true)
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : "Upload failed. Please try again.")
    } finally {
      setUploading(false)
    }
  }

  function triggerSubmit(intent: "draft" | "schedule" | "publish") {
    if (mode === "visual" && visualRef.current) {
      setContent(htmlToMarkdown(visualRef.current.innerHTML))
    }
    setSubmitIntent(intent)
    setPublished(intent !== "draft")
    if (intentRef.current) intentRef.current.value = intent
    try {
      localStorage.removeItem(autosaveKey)
    } catch {
      // Ignore
    }
    requestAnimationFrame(() => formRef.current?.requestSubmit())
  }

  function leave(event?: React.MouseEvent) {
    if (dirty && !window.confirm("Discard your unsaved changes?")) {
      event?.preventDefault()
      return false
    }
    return true
  }

  const allTags = [...new Set([...tags, ...tagInput.split(",").map(tag => tag.trim()).filter(Boolean)])]
  const allSecKw = useMemo(
    () => [...new Set([...secondaryKeywords, ...secKwInput.split(",").map(k => k.trim()).filter(Boolean)])],
    [secondaryKeywords, secKwInput]
  )
  const words = wordCount(content)
  const headings = useMemo(() => extractHeadings(content), [content])
  const seoReport = useMemo(
    () =>
      evaluateBlogSeo({
        title, slug, excerpt, content, seoTitle, seoDescription,
        primaryKeyword, secondaryKeywords: allSecKw, image, alt, imageDecorative,
        faqCount: faq.filter(f => f.question.trim() && f.answer.trim()).length, noindex,
      }),
    [title, slug, excerpt, content, seoTitle, seoDescription, primaryKeyword, allSecKw, image, alt, imageDecorative, faq, noindex]
  )

  const linkOptions = useMemo(() => getInternalLinkOptions(otherArticles), [otherArticles])
  const linkSuggestions = useMemo(
    () => suggestInternalLinks(`${title} ${primaryKeyword} ${category} ${content.slice(0, 800)}`, linkOptions, post?.slug, 5),
    [title, primaryKeyword, category, content, linkOptions, post?.slug]
  )

  // Duplicate metadata checks against other posts
  const resolvedSeoTitle = formatBrandTitle(seoTitle, title || "Untitled story")
  const resolvedSeoDesc = sanitizeMetaDescription(seoDescription, excerpt)
  const duplicateTitle = otherArticles.find(a => formatBrandTitle(a.seoTitle, a.title).toLowerCase() === resolvedSeoTitle.toLowerCase())
  const duplicateDesc = resolvedSeoDesc.length > 0
    ? otherArticles.find(a => sanitizeMetaDescription(a.seoDescription, a.excerpt).toLowerCase() === resolvedSeoDesc.toLowerCase())
    : undefined

  const slugChanged = Boolean(post?.slug && slug && post.slug !== slug)
  const isScheduled = published && date && new Date(`${date}:00Z`) > new Date()
  const statusLabel = isScheduled ? `Scheduled (${date} UTC)` : published ? "Published" : "Draft"
  const scoreColor = seoReport.score >= 80 ? "text-green-700 bg-green-50 border-green-200" : seoReport.score >= 55 ? "text-amber-700 bg-amber-50 border-amber-200" : "text-slate-700 bg-slate-100 border-slate-200"

  const tools: [string, string, string?, boolean?][] = [
    ["H2", "## ", "", true],
    ["H3", "### ", "", true],
    ["H4", "#### ", "", true],
    ["H5", "##### ", "", true],
    ["H6", "###### ", "", true],
    ["Bold", "**", "**"],
    ["Italic", "*", "*"],
    ["Strike", "~~", "~~"],
    ["Bullets", "- ", "", true],
    ["Numbers", "1. ", "", true],
    ["Quote", "> ", "", true],
    ["Code", "`", "`"],
  ]

  return (
    <>
      <form ref={formRef} action={action}>
        <input type="hidden" name="original" value={post?.slug || ""} />
        <input type="hidden" name="intent" ref={intentRef} defaultValue={submitIntent} />
        <input type="hidden" name="content" value={content} />
        <input type="hidden" name="tags" value={allTags.join(",")} />
        <input type="hidden" name="secondaryKeywords" value={allSecKw.join(",")} />
        <input type="hidden" name="publishedAt" value={date ? `${date}:00Z` : ""} />
        <input type="hidden" name="faq" value={JSON.stringify(faq)} />
        <input type="hidden" name="relatedServices" value={relatedServices.join(",")} />

        <header className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div className="flex min-w-0 items-center gap-3">
            <Link href="/admin" onClick={leave} aria-label="Back to articles" className={button}>
              <ArrowLeft className="size-4" />
            </Link>
            <div className="min-w-0">
              <p className="text-xs text-slate-500">Journal / {post ? "Edit story" : "Create story"}</p>
              <h1 className="mt-0.5 max-w-lg truncate text-xl font-semibold">{title || "Untitled story"}</h1>
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full bg-brand-soft px-2.5 py-0.5 font-medium text-brand">{statusLabel}</span>
                <span className={`rounded-full border px-2.5 py-0.5 font-medium ${scoreColor}`}>SEO {seoReport.score}/100</span>
                <span className="text-slate-500">
                  {pending ? "Saving..." : autosaveStatus === "saved" ? "Autosaved locally" : autosaveStatus === "dirty" ? "Unsaved changes" : "All changes saved"}
                </span>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {revisions.length > 0 && (
              <button type="button" onClick={() => revisionsDialog.current?.showModal()} className={`${button} inline-flex items-center gap-1.5`}>
                <History className="size-3.5" />
                Revisions ({revisions.length})
              </button>
            )}
            <button type="button" onClick={() => preview.current?.showModal()} className={`${button} inline-flex items-center gap-1.5`}>
              <Eye className="size-3.5" />
              Preview
            </button>
            <button
              type="button"
              disabled={pending || uploading}
              onClick={() => triggerSubmit("draft")}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Save draft
            </button>
            <button
              type="button"
              disabled={pending || uploading}
              onClick={() => triggerSubmit("schedule")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-brand/30 bg-brand-soft px-4 py-2.5 text-xs font-semibold text-brand hover:bg-brand/10 disabled:opacity-50"
            >
              <CalendarClock className="size-3.5" />
              Schedule
            </button>
            <button
              type="button"
              disabled={pending || uploading}
              onClick={() => triggerSubmit("publish")}
              className="rounded-xl bg-brand px-4 py-2.5 text-xs font-semibold text-white hover:bg-brand-hover disabled:opacity-50"
            >
              {pending ? "Saving..." : post?.published && (!post.publishedAt || new Date(post.publishedAt) <= new Date()) ? "Update published" : "Publish now"}
            </button>
          </div>
        </header>

        {recoverable && (
          <div role="status" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <span className="inline-flex items-center gap-2"><RotateCcw className="size-4" />Unsaved local draft found. Restore it?</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => { applySnapshot(recoverable); setRecoverable(null) }}
                className="rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white"
              >
                Restore draft
              </button>
              <button
                type="button"
                onClick={() => {
                  try { localStorage.removeItem(autosaveKey) } catch {}
                  setRecoverable(null)
                }}
                className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-medium"
              >
                Discard
              </button>
            </div>
          </div>
        )}

        {state.error && <p role="alert" className="mb-5 rounded-xl bg-red-50 p-4 text-sm text-red-800">{state.error}</p>}

        <div className="grid items-start gap-7 xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="min-w-0 space-y-6">
            {/* Story essentials */}
            <section className={card}>
              <div className="flex items-center gap-3 border-b border-slate-100 p-5">
                <FileText className="size-5 text-brand" />
                <div>
                  <h2 className="font-semibold">Story essentials</h2>
                  <p className="text-xs text-slate-500">Article title is used as the single H1 on the public page</p>
                </div>
              </div>
              <div className="space-y-4 p-5">
                <label className="block text-sm font-medium">
                  Article title (H1) <span className="float-right text-xs font-normal text-slate-400">{title.length} characters</span>
                  <input
                    name="title"
                    required
                    maxLength={2000}
                    value={title}
                    onChange={e => {
                      setTitle(e.target.value)
                      if (!slugEdited) setSlug(slugify(e.target.value))
                    }}
                    placeholder="The story behind your next project"
                    className={input}
                  />
                </label>
                <label className="block text-sm font-medium">
                  Short excerpt
                  <textarea
                    name="excerpt"
                    required
                    maxLength={2000}
                    rows={3}
                    value={excerpt}
                    onChange={e => setExcerpt(e.target.value)}
                    placeholder="A unique summary for article cards and fallback meta description."
                    className={input}
                  />
                </label>
                <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                  <label className="flex flex-wrap items-center gap-1">
                    <span>Public URL: /news/</span>
                    <input
                      aria-label="URL slug"
                      name="slug"
                      required
                      maxLength={150}
                      pattern="[a-z0-9]+(-[a-z0-9]+)*"
                      value={slug}
                      onChange={e => { setSlug(slugify(e.target.value)); setSlugEdited(true) }}
                      className="min-w-44 flex-1 border-b border-slate-300 bg-transparent p-1 text-slate-800 outline-brand"
                      placeholder="your-story"
                    />
                  </label>
                  {slugChanged && (
                    <p className="mt-2 flex items-center gap-1.5 text-xs text-amber-700">
                      <AlertTriangle className="size-3.5 shrink-0" />
                      Changing a published slug automatically creates a permanent redirect from <code>/news/{post?.slug}</code> to <code>/news/{slug}</code>.
                    </p>
                  )}
                </div>
              </div>
            </section>

            {/* Article content: Visual + Markdown */}
            <section className={card}>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
                <div className="flex items-center gap-3">
                  <BookOpen className="size-5 text-brand" />
                  <div>
                    <h2 className="font-semibold">Article content</h2>
                    <p className="text-xs text-slate-500">Switch seamlessly between Visual and Markdown modes</p>
                  </div>
                </div>
                <div role="group" aria-label="Editor view" className="flex flex-wrap rounded-full bg-slate-100 p-1">
                  {(["visual", "split", "write", "preview"] as const).map(view => (
                    <button
                      key={view}
                      type="button"
                      aria-pressed={mode === view}
                      onClick={() => switchMode(view)}
                      className={`rounded-full px-3 py-1.5 text-xs font-medium ${mode === view ? "bg-white text-brand shadow-sm" : "text-slate-600"}`}
                    >
                      {view === "visual" ? "Visual" : view === "split" ? "Split view" : view === "write" ? "Markdown" : "Preview"}
                    </button>
                  ))}
                </div>
              </div>

              <div role="toolbar" aria-label="Article formatting" className="flex flex-wrap items-center gap-1.5 border-b border-slate-100 p-3">
                {tools.map(([label, prefix, suffix, line]) => (
                  <button key={label} type="button" title={label} onMouseDown={e => e.preventDefault()} onClick={() => format(prefix, suffix, line)} className={button}>
                    {label}
                  </button>
                ))}
                <button type="button" title="Highlight" onMouseDown={e => e.preventDefault()} onClick={() => format("==", "==")} className={`${button} inline-flex items-center gap-1`}>
                  <Highlighter className="size-3.5" />Highlight
                </button>
                <span className="mx-1 h-4 w-px bg-slate-200" aria-hidden="true" />
                <button type="button" title="Align left" aria-label="Align left" onMouseDown={e => e.preventDefault()} onClick={() => applyAlign("left")} className={button}><AlignLeft className="size-3.5" /></button>
                <button type="button" title="Align center" aria-label="Align center" onMouseDown={e => e.preventDefault()} onClick={() => applyAlign("center")} className={button}><AlignCenter className="size-3.5" /></button>
                <button type="button" title="Align right" aria-label="Align right" onMouseDown={e => e.preventDefault()} onClick={() => applyAlign("right")} className={button}><AlignRight className="size-3.5" /></button>
                <span className="mx-1 h-4 w-px bg-slate-200" aria-hidden="true" />
                <button type="button" onMouseDown={e => e.preventDefault()} onClick={() => insertMarkdown("\n\n---\n\n")} className={button}>Divider</button>
                <button type="button" onMouseDown={e => e.preventDefault()} onClick={openLinkDialog} className={`${button} inline-flex items-center gap-1`}>
                  <Link2 className="size-3.5" />Link
                </button>
                <button type="button" onMouseDown={e => e.preventDefault()} onClick={() => insertMarkdown("\n\n| Column | Column |\n| --- | --- |\n| Value | Value |\n\n")} className={button}>Table</button>
                <button type="button" onMouseDown={e => e.preventDefault()} onClick={() => setMediaModal("inline")} className={`${button} inline-flex items-center gap-1`}>
                  <ImagePlus className="size-3.5" />Image
                </button>
              </div>

              <div className={`grid gap-5 p-5 ${mode === "split" ? "lg:grid-cols-2" : ""}`}>
                {mode === "visual" && (
                  <div>
                    <p className="mb-2 text-xs font-medium text-brand">Visual rich-text editor</p>
                    <div
                      ref={visualRef}
                      contentEditable
                      suppressContentEditableWarning
                      aria-label="Visual article editor"
                      onInput={syncFromVisual}
                      onBlur={syncFromVisual}
                      className="blog-markdown min-h-[520px] rounded-xl border border-slate-200 bg-white p-5 text-base leading-8 text-slate-800 outline-none focus:border-brand focus:ring-2 focus:ring-brand/10 [&_a]:text-brand [&_a]:underline [&_blockquote]:border-l-4 [&_blockquote]:border-brand [&_blockquote]:bg-brand-soft [&_blockquote]:px-4 [&_blockquote]:py-1 [&_h2]:mt-6 [&_h2]:text-2xl [&_h2]:font-semibold [&_h3]:mt-5 [&_h3]:text-xl [&_h3]:font-semibold [&_h4]:mt-4 [&_h4]:text-lg [&_h4]:font-semibold [&_img]:my-4 [&_img]:max-w-full [&_img]:rounded-xl [&_mark]:rounded [&_mark]:bg-amber-100 [&_mark]:px-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_table]:w-full [&_table]:border-collapse [&_td]:border [&_td]:border-slate-200 [&_td]:p-2 [&_th]:border [&_th]:border-slate-200 [&_th]:bg-slate-50 [&_th]:p-2 [&_ul]:list-disc [&_ul]:pl-6"
                    />
                  </div>
                )}
                {(mode === "write" || mode === "split") && (
                  <div>
                    <label htmlFor="article-content" className="mb-2 block text-xs font-medium text-slate-500">
                      Writing editor <span className="float-right">Ctrl+B / Ctrl+I</span>
                    </label>
                    <textarea
                      id="article-content"
                      ref={textarea}
                      maxLength={150000}
                      value={content}
                      onChange={e => setContent(e.target.value)}
                      onKeyDown={e => {
                        if ((e.ctrlKey || e.metaKey) && ["b", "i"].includes(e.key.toLowerCase())) {
                          e.preventDefault()
                          const mark = e.key.toLowerCase() === "b" ? "**" : "*"
                          format(mark, mark)
                        }
                      }}
                      placeholder={"Start with an introduction.\n\n## Section headline\nTell the story of your project.\n\n- Key detail\n- Another detail\n\n> An insight worth sharing"}
                      className="min-h-[520px] w-full resize-y rounded-xl border border-slate-200 bg-slate-50/50 p-4 font-mono text-sm leading-7 outline-none focus:border-brand focus:ring-2 focus:ring-brand/10"
                    />
                  </div>
                )}
                {(mode === "preview" || mode === "split") && (
                  <div>
                    <p className="mb-2 text-xs font-medium text-brand">Live reading preview</p>
                    <div className="min-h-[520px] overflow-auto rounded-xl border border-slate-200 p-5">
                      {content.trim() ? <MarkdownContent content={content} /> : (
                        <div className="py-32 text-center text-slate-400">
                          <FileText className="mx-auto mb-3 size-9" />
                          <p className="text-sm">Your live preview will appear here.</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
              <div className="flex flex-wrap justify-between gap-2 border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
                <span>H2–H6, bold, italic, strike, highlight, alignment, lists, quotes, links, tables &amp; inline images</span>
                <span>{words} words · {readMinutes(content)} min read · {content.length} chars</span>
              </div>
            </section>

            {/* Reusable blocks: FAQ & Enquiry CTA & Related Services */}
            <section className={card}>
              <div className="flex items-center justify-between border-b border-slate-100 p-5">
                <div>
                  <h2 className="font-semibold">FAQ accordion block</h2>
                  <p className="text-xs text-slate-500">Rendered as an accessible accordion + FAQPage JSON-LD</p>
                </div>
                <button type="button" onClick={() => setFaq(prev => [...prev, { question: "", answer: "" }])} className={`${button} inline-flex items-center gap-1`}>
                  <Plus className="size-3.5" />Add FAQ
                </button>
              </div>
              <div className="space-y-3 p-5">
                {faq.length === 0 ? (
                  <p className="text-xs text-slate-500">No FAQs added yet.</p>
                ) : faq.map((item, idx) => (
                  <div key={idx} className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-600">Question {idx + 1}</span>
                      <button type="button" aria-label={`Remove FAQ ${idx + 1}`} onClick={() => setFaq(prev => prev.filter((_, i) => i !== idx))} className="text-slate-400 hover:text-red-600">
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                    <input
                      value={item.question}
                      onChange={e => setFaq(prev => prev.map((row, i) => i === idx ? { ...row, question: e.target.value } : row))}
                      placeholder="What is the typical timeline?"
                      className={input}
                    />
                    <textarea
                      rows={2}
                      value={item.answer}
                      onChange={e => setFaq(prev => prev.map((row, i) => i === idx ? { ...row, answer: e.target.value } : row))}
                      placeholder="Give a concise, helpful answer."
                      className={input}
                    />
                  </div>
                ))}
              </div>
            </section>

            {/* Related services & Enquiry CTA */}
            <section className={card}>
              <div className="border-b border-slate-100 p-5">
                <h2 className="font-semibold">Enquiry button &amp; related services</h2>
                <p className="text-xs text-slate-500">Guide readers to the right Alfa Gulf service page</p>
              </div>
              <div className="space-y-5 p-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-xs font-medium text-slate-700">
                    Enquiry button label
                    <input name="ctaLabel" maxLength={80} value={ctaLabel} onChange={e => setCtaLabel(e.target.value)} className={input} placeholder="Explore our services" />
                  </label>
                  <label className="block text-xs font-medium text-slate-700">
                    Enquiry button link
                    <input name="ctaHref" maxLength={300} value={ctaHref} onChange={e => setCtaHref(e.target.value)} className={input} placeholder="/services or #enquiry" />
                  </label>
                </div>
                <div>
                  <p className="mb-2 text-xs font-medium text-slate-700">Related services ({relatedServices.length} selected)</p>
                  <div className="flex max-h-48 flex-wrap gap-1.5 overflow-auto rounded-xl border border-slate-200 p-3">
                    {SERVICE_LINK_OPTIONS.map(service => {
                      const active = relatedServices.includes(service.href)
                      return (
                        <button
                          key={service.href}
                          type="button"
                          aria-pressed={active}
                          onClick={() =>
                            setRelatedServices(prev =>
                              prev.includes(service.href)
                                ? prev.filter(h => h !== service.href)
                                : [...prev, service.href].slice(0, 6)
                            )
                          }
                          className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${active ? "bg-brand text-white" : "bg-slate-100 text-slate-600 hover:bg-brand-soft hover:text-brand"}`}
                        >
                          {service.title}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>
            </section>
            {/* SEO & Search Appearance (full width in main column to prevent sidebar dead space) */}
            <section id="seo-panel" className={card}>
              <div className="flex items-center justify-between border-b border-slate-100 p-5">
                <div>
                  <h2 className="flex items-center gap-2 font-semibold"><Sparkles className="size-4 text-brand" />SEO &amp; search preview</h2>
                  <p className="mt-0.5 text-xs text-slate-500">Added from Section 08 of the brief — suggestions are advisory and never block saving.</p>
                </div>
                <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${scoreColor}`}>{seoReport.score}/100</span>
              </div>
              <div className="grid gap-6 p-5 lg:grid-cols-2">
                <div className="space-y-4">
                  <label className="block text-xs font-medium text-slate-700">
                    Primary keyword
                    <input name="primaryKeyword" maxLength={100} value={primaryKeyword} onChange={e => setPrimaryKeyword(e.target.value)} className={input} placeholder="e.g. MEP coordination Saudi Arabia" />
                  </label>
                  <div>
                    <label htmlFor="sec-kw-input" className="text-xs font-medium text-slate-700">Secondary keywords</label>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {secondaryKeywords.map(kw => (
                        <span key={kw} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-700">
                          {kw}
                          <button type="button" aria-label={`Remove keyword ${kw}`} onClick={() => setSecondaryKeywords(prev => prev.filter(v => v !== kw))}><X className="size-3" /></button>
                        </span>
                      ))}
                    </div>
                    <div className="flex items-end gap-2">
                      <input id="sec-kw-input" value={secKwInput} onChange={e => setSecKwInput(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addSecondaryKeywords() } }} placeholder="Comma-separated" className={input} />
                      <button type="button" onClick={addSecondaryKeywords} className={button}>Add</button>
                    </div>
                  </div>

                  <label className="block text-xs font-medium text-slate-700">
                    SEO title <span className="float-right font-normal text-slate-400">{(seoTitle || title).length} chars (guide: 50–60)</span>
                    <input name="seoTitle" maxLength={120} value={seoTitle} onChange={e => setSeoTitle(e.target.value)} className={input} placeholder={title || "Article title"} />
                  </label>
                  {duplicateTitle && (
                    <p className="flex items-start gap-1.5 rounded-lg bg-amber-50 p-2 text-[11px] text-amber-800">
                      <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />Duplicate SEO title matches &ldquo;{duplicateTitle.title}&rdquo;.
                    </p>
                  )}

                  <label className="block text-xs font-medium text-slate-700">
                    SEO description <span className="float-right font-normal text-slate-400">{resolvedSeoDesc.length} chars (guide: 150–160)</span>
                    <textarea name="seoDescription" maxLength={320} rows={3} value={seoDescription} onChange={e => setSeoDescription(e.target.value)} className={input} placeholder={excerpt || "Article summary"} />
                  </label>
                  {duplicateDesc && (
                    <p className="flex items-start gap-1.5 rounded-lg bg-amber-50 p-2 text-[11px] text-amber-800">
                      <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />Duplicate meta description matches &ldquo;{duplicateDesc.title}&rdquo;.
                    </p>
                  )}

                  <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                    <p className="truncate text-[11px] text-emerald-700">{canonicalUrl || `https://alfa-gulf.com/news/${slug || "your-story"}`}</p>
                    <p className="mt-0.5 break-words text-sm font-medium text-brand">{resolvedSeoTitle}</p>
                    <p className="mt-1 break-words text-xs text-slate-600">{resolvedSeoDesc || "Your search snippet summary appears here."}</p>
                  </div>

                  <label className="block text-xs font-medium text-slate-700">
                    Canonical URL override (optional)
                    <input name="canonicalUrl" maxLength={500} value={canonicalUrl} onChange={e => setCanonicalUrl(e.target.value)} className={input} placeholder={`https://alfa-gulf.com/news/${slug || "your-story"}`} />
                    {canonicalUrl && !validCanonical(canonicalUrl) && (
                      <span className="mt-1 block text-[11px] text-red-700">Use a clean HTTPS URL without query parameters or hash.</span>
                    )}
                  </label>

                  <label className="flex items-center justify-between rounded-xl bg-slate-50 p-3 text-xs font-medium text-slate-700">
                    Noindex (hide from search engines)
                    <input type="checkbox" name="noindex" checked={noindex} onChange={e => setNoindex(e.target.checked)} className="size-4 accent-brand" />
                  </label>
                </div>

                <div className="space-y-4">
                  <details className="rounded-xl border border-slate-200 p-3">
                    <summary className="cursor-pointer text-xs font-semibold text-slate-700">Open Graph &amp; X card overrides</summary>
                    <div className="mt-3 space-y-3">
                      <label className="block text-[11px] font-medium text-slate-600">OG title<input name="ogTitle" maxLength={120} value={ogTitle} onChange={e => setOgTitle(e.target.value)} className={input} placeholder="Defaults to SEO title" /></label>
                      <label className="block text-[11px] font-medium text-slate-600">OG description<textarea name="ogDescription" maxLength={300} rows={2} value={ogDescription} onChange={e => setOgDescription(e.target.value)} className={input} placeholder="Defaults to meta description" /></label>
                      <label className="block text-[11px] font-medium text-slate-600">OG image URL<input name="ogImage" maxLength={2000} value={ogImage} onChange={e => setOgImage(e.target.value)} className={input} placeholder="Defaults to cover image" /></label>
                      <label className="block text-[11px] font-medium text-slate-600">X / Twitter title<input name="twitterTitle" maxLength={120} value={twitterTitle} onChange={e => setTwitterTitle(e.target.value)} className={input} placeholder="Defaults to OG/SEO title" /></label>
                      <label className="block text-[11px] font-medium text-slate-600">X / Twitter description<textarea name="twitterDescription" maxLength={300} rows={2} value={twitterDescription} onChange={e => setTwitterDescription(e.target.value)} className={input} placeholder="Defaults to OG/meta description" /></label>
                    </div>
                  </details>

                  <details className="rounded-xl border border-slate-200 p-3">
                    <summary className="cursor-pointer text-xs font-semibold text-slate-700">Advisory SEO checks ({seoReport.checks.filter(c => c.passed).length}/{seoReport.checks.length})</summary>
                    <ul className="mt-3 space-y-2 text-xs">
                      {seoReport.checks.map(check => (
                        <li key={check.id} className="flex items-start gap-2">
                          {check.passed ? (
                            <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-green-600" />
                          ) : check.severity === "warn" ? (
                            <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-amber-600" />
                          ) : (
                            <Info className="mt-0.5 size-3.5 shrink-0 text-slate-400" />
                          )}
                          <span className="min-w-0">
                            <span className="block font-medium text-slate-800">{check.label}</span>
                            <span className="block text-[11px] text-slate-500">{check.detail}</span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </details>

                  {linkSuggestions.length > 0 && (
                    <div className="rounded-xl border border-slate-200 p-3">
                      <p className="text-xs font-semibold text-slate-700">Internal link suggestions</p>
                      <ul className="mt-2 space-y-1.5">
                        {linkSuggestions.map(s => (
                          <li key={s.href} className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="truncate text-slate-600">{s.title}</span>
                            <button
                              type="button"
                              onClick={() => handleInsertLink({ text: s.title, href: s.href, newTab: false })}
                              className="shrink-0 font-medium text-brand hover:underline"
                            >
                              Insert
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            </section>
          </div>

          {/* Right sidebar */}
          <aside className="space-y-6 xl:sticky xl:top-6">
            {/* Cover image */}
            <section className={card}>
              <h2 className="flex items-center gap-2 border-b border-slate-100 p-5 font-semibold">
                <ImagePlus className="size-5 text-brand" />Cover image
              </h2>
              <div className="space-y-3.5 p-5">
                <label
                  onDragOver={e => { e.preventDefault(); setDragging(true) }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={e => { e.preventDefault(); setDragging(false); if (!uploading) void uploadCover(e.dataTransfer.files[0]) }}
                  className={`relative flex min-h-40 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed text-center ${dragging ? "border-brand bg-brand-soft" : "border-slate-200 bg-slate-50"}`}
                >
                  {image && validCover(image) ? (
                    <img src={image} alt={imageDecorative ? "" : alt || "Cover preview"} className={`${coverAspect} w-full object-cover`} />
                  ) : (
                    <div className="p-5">
                      <Upload className="mx-auto mb-3 size-6 text-brand" />
                      <span className="block text-sm font-medium">Upload cover photo</span>
                      <span className="mt-1 block text-xs text-slate-500">Drop or browse. JPG, PNG, WebP up to 5 MB.</span>
                    </div>
                  )}
                  <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" aria-label="Upload cover image" disabled={uploading} onChange={e => { void uploadCover(e.target.files?.[0]); e.target.value = "" }} className="absolute inset-0 size-full cursor-pointer opacity-0 focus:opacity-100" />
                </label>

                {image && validCover(image) && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] text-slate-500">Crop preview:</span>
                    {ASPECTS.map(item => (
                      <button key={item.key} type="button" aria-pressed={coverAspect === item.key} onClick={() => setCoverAspect(item.key)} className={`rounded px-2 py-0.5 text-[10px] font-medium ${coverAspect === item.key ? "bg-brand text-white" : "bg-slate-100 text-slate-600"}`}>
                        {item.label}
                      </button>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <button type="button" disabled={uploading} onClick={() => fileInput.current?.click()} className={`${button} flex items-center justify-center gap-1.5`}>
                    <Upload className="size-3.5 text-brand" />{uploading ? "Uploading..." : image ? "Change cover image" : "Choose cover"}
                  </button>
                  <button type="button" onClick={() => setMediaModal("cover")} className={`${button} flex items-center justify-center gap-1.5`}>
                    <Search className="size-3.5 text-brand" />Media library
                  </button>
                </div>

                {uploadSuccess && !uploading && (
                  <p role="status" className="rounded-lg bg-green-50 p-2.5 text-xs text-green-800">
                    Cover uploaded. Click <strong>Publish now</strong> or <strong>Save draft</strong> to apply it to this article.
                  </p>
                )}
                {uploadError && <p role="alert" className="text-xs text-red-700">{uploadError}</p>}

                <label className="block text-xs font-medium text-slate-600">
                  Or use an existing image path / Unsplash URL
                  <input name="image" required maxLength={2000} value={image} onChange={e => { setImage(e.target.value); setUploadSuccess(false) }} className={input} placeholder="/service-img/mep-01.jpg" />
                </label>

                <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                  <input type="checkbox" name="imageDecorative" checked={imageDecorative} onChange={e => setImageDecorative(e.target.checked)} className="size-4 accent-brand" />
                  Mark cover as decorative (empty alt=&quot;&quot;)
                </label>
                {!imageDecorative && (
                  <label className="block text-xs font-medium text-slate-700">
                    Image description (alt text)
                    <input name="alt" required maxLength={2000} value={alt} onChange={e => setAlt(e.target.value)} className={input} placeholder="Describe the cover for screen readers" />
                  </label>
                )}
                <label className="block text-xs font-medium text-slate-700">
                  Image caption (optional)
                  <input name="imageCaption" maxLength={500} value={imageCaption} onChange={e => setImageCaption(e.target.value)} className={input} placeholder="Displayed below the cover image" />
                </label>
              </div>
            </section>

            {/* Story settings */}
            <section className={card}>
              <h2 className="flex items-center gap-2 border-b border-slate-100 p-5 font-semibold">
                <Tags className="size-5 text-brand" />Story settings
              </h2>
              <div className="space-y-4 p-5">
                <label className="block text-xs font-medium text-slate-700">
                  Category / topic
                  <input name="category" required maxLength={100} value={category} onChange={e => setCategory(e.target.value)} className={input} />
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {suggestions.map(item => (
                    <button type="button" key={item} onClick={() => setCategory(item)} aria-pressed={category === item} className={`rounded-full px-2.5 py-1 text-[11px] ${category === item ? "bg-brand text-white" : "bg-slate-100 text-slate-600"}`}>
                      {item}
                    </button>
                  ))}
                </div>
                <div>
                  <label htmlFor="tag-input" className="text-xs font-medium text-slate-700">Tags</label>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {tags.map(tag => (
                      <span key={tag} className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2.5 py-1 text-[11px] text-brand">
                        {tag}
                        <button type="button" aria-label={`Remove tag ${tag}`} onClick={() => setTags(tags.filter(v => v !== tag))}><X className="size-3" /></button>
                      </span>
                    ))}
                  </div>
                  <div className="flex items-end gap-2">
                    <input id="tag-input" value={tagInput} onChange={e => setTagInput(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addTags() } }} placeholder="Comma-separated tags" className={input} />
                    <button type="button" onClick={addTags} className={button}>Add</button>
                  </div>
                  {tagError && <p role="alert" className="mt-1 text-xs text-red-700">{tagError}</p>}
                </div>

                <div className="grid gap-3 border-t border-slate-100 pt-4">
                  <label className="block text-xs font-medium text-slate-700">
                    Author name
                    <input name="authorName" maxLength={120} value={authorName} onChange={e => setAuthorName(e.target.value)} className={input} />
                  </label>
                  <label className="block text-xs font-medium text-slate-700">
                    Author role
                    <input name="authorRole" maxLength={120} value={authorRole} onChange={e => setAuthorRole(e.target.value)} className={input} />
                  </label>
                </div>

                <label className="block border-t border-slate-100 pt-4 text-xs font-medium text-slate-700">
                  Publication / schedule date (UTC)
                  <input type="datetime-local" value={date} onChange={e => setDate(e.target.value)} className={input} />
                  <span className="mt-1 block text-[11px] font-normal text-slate-500">
                    {date ? `Selected: ${date.replace("T", " ")} UTC.` : "Leave blank to publish immediately."} Click <strong>Schedule</strong> for future UTC times.
                  </span>
                </label>

                <label className="flex items-center justify-between rounded-xl bg-slate-50 p-3 text-xs font-medium text-slate-700">
                  Show table of contents
                  <input type="checkbox" name="showToc" checked={showToc} onChange={e => setShowToc(e.target.checked)} className="size-4 accent-brand" />
                </label>
              </div>
            </section>
          </aside>
        </div>
      </form>

      {/* Media library modal */}
      <MediaLibraryModal
        open={mediaModal !== null}
        mode={mediaModal || "cover"}
        onClose={() => setMediaModal(null)}
        onSelect={handleMediaSelect}
      />

      {/* Link insert modal */}
      <LinkInsertModal
        open={linkOpen}
        initialText={linkInitialText}
        options={linkOptions}
        onClose={() => setLinkOpen(false)}
        onInsert={handleInsertLink}
      />

      {/* Revisions modal */}
      <dialog
        ref={revisionsDialog}
        aria-labelledby="revisions-title"
        className="fixed inset-0 m-auto max-h-[85dvh] w-[min(640px,94vw)] max-w-none overflow-auto rounded-2xl bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-900/60"
      >
        <div className="sticky top-0 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
          <h2 id="revisions-title" className="font-semibold">Revision history</h2>
          <button type="button" onClick={() => revisionsDialog.current?.close()} aria-label="Close revisions" className={button}><X className="size-4" /></button>
        </div>
        <div className="divide-y divide-slate-100 p-2">
          {revisions.map(rev => (
            <div key={rev.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <p className="text-sm font-medium">{String(rev.snapshot.title || "Untitled")}</p>
                <p className="text-xs text-slate-500">
                  {new Date(rev.createdAt).toLocaleString("en-GB", { timeZone: "UTC" })} UTC · by {rev.createdBy || "admin"} · {rev.snapshot.published ? "Published" : "Draft"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  applySnapshot(rev.snapshot)
                  revisionsDialog.current?.close()
                }}
                className="rounded-lg bg-brand-soft px-3 py-1.5 text-xs font-semibold text-brand hover:bg-brand/15"
              >
                Restore into editor
              </button>
            </div>
          ))}
        </div>
      </dialog>

      {/* Full-screen Desktop & Mobile reading preview */}
      <dialog
        ref={preview}
        aria-labelledby="preview-heading"
        className="fixed inset-0 m-auto max-h-[95dvh] w-[min(1160px,95vw)] max-w-none overflow-auto rounded-2xl bg-slate-100 p-0 text-slate-900 shadow-2xl backdrop:bg-slate-900/60"
      >
        <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-6 py-4">
          <h2 id="preview-heading" className="font-semibold">Reading preview (private / unsaved)</h2>
          <div className="flex items-center gap-2">
            <div role="group" aria-label="Preview device" className="flex rounded-full bg-slate-100 p-1">
              <button type="button" aria-pressed={previewDevice === "desktop"} onClick={() => setPreviewDevice("desktop")} className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium ${previewDevice === "desktop" ? "bg-white text-brand shadow-sm" : "text-slate-600"}`}>
                <Monitor className="size-3.5" />Desktop
              </button>
              <button type="button" aria-pressed={previewDevice === "mobile"} onClick={() => setPreviewDevice("mobile")} className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium ${previewDevice === "mobile" ? "bg-white text-brand shadow-sm" : "text-slate-600"}`}>
                <Smartphone className="size-3.5" />Mobile
              </button>
            </div>
            <button type="button" onClick={() => preview.current?.close()} aria-label="Close preview" className={button}><X className="size-4" /></button>
          </div>
        </div>
        <div className={`mx-auto my-6 bg-white shadow-sm ${previewDevice === "mobile" ? "w-[390px] max-w-full rounded-2xl border border-slate-200 px-5 py-8" : "max-w-4xl rounded-xl px-8 py-12"}`}>
          <article>
            <p className="text-xs text-slate-500">Home / Journal / <span className="text-slate-800">{title || "Untitled story"}</span></p>
            <p className="mt-5 text-sm font-medium text-brand">{category} · {readMinutes(content)} min read</p>
            <h1 className="mt-3 text-3xl font-medium leading-tight sm:text-4xl">{title || "Untitled story"}</h1>
            <p className="mt-4 text-base leading-7 text-slate-600">{excerpt}</p>
            <p className="mt-4 text-xs text-slate-500">By <strong className="text-slate-800">{authorName}</strong> · {authorRole}</p>
            {image && validCover(image) && (
              <figure className="my-7">
                <img src={image} alt={imageDecorative ? "" : alt} className="aspect-[16/9] w-full rounded-md object-cover" />
                {imageCaption && <figcaption className="mt-2 text-xs text-slate-500">{imageCaption}</figcaption>}
              </figure>
            )}
            {showToc && headings.length > 0 && (
              <nav aria-label="Table of contents" className="mb-8 rounded-md bg-brand-soft p-5">
                <p className="text-xs font-semibold uppercase tracking-wide text-brand">Contents</p>
                <ul className="mt-2 space-y-1 text-sm text-slate-700">
                  {headings.map(h => (
                    <li key={h.id} className={h.level >= 3 ? "pl-4" : ""}>{h.text}</li>
                  ))}
                </ul>
              </nav>
            )}
            <MarkdownContent content={content} />
            {faq.filter(f => f.question && f.answer).length > 0 && (
              <section className="mt-10 border-t border-slate-200 pt-8">
                <h2 className="text-2xl font-medium">Frequently asked questions</h2>
                <div className="mt-4 space-y-3">
                  {faq.filter(f => f.question && f.answer).map((item, i) => (
                    <details key={i} className="rounded-md border border-slate-200 p-4">
                      <summary className="cursor-pointer text-sm font-medium">{item.question}</summary>
                      <p className="mt-2 text-sm leading-6 text-slate-600">{item.answer}</p>
                    </details>
                  ))}
                </div>
              </section>
            )}
            <div className="mt-8 flex flex-wrap gap-2">
              {allTags.map(tag => <span key={tag} className="rounded-full bg-brand-soft px-3 py-1 text-xs font-medium text-brand">{tag}</span>)}
            </div>
            <div className="mt-8 rounded-md bg-brand-soft p-6">
              <h2 className="text-xl font-medium">Planning your next project?</h2>
              <p className="mt-2 text-sm text-slate-600">Explore how Alfa Gulf brings construction and technology services together.</p>
              <span className="mt-3 inline-flex text-sm font-medium text-brand">{ctaLabel || "Explore our services"} →</span>
            </div>
          </article>
        </div>
      </dialog>
    </>
  )
}
