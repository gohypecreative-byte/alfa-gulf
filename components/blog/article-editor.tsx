"use client"

/* eslint-disable @next/next/no-img-element -- Covers use the same validated sources in previews and published content. */
import Link from "next/link"
import { useActionState, useEffect, useRef, useState } from "react"
import { ArrowLeft, Eye, Upload, X, FileText, BookOpen, Tags, ImagePlus } from "lucide-react"
import { saveArticle } from "@/app/admin/actions"
import { articleContent, readMinutes, safeLink, validCover, wordCount } from "@/lib/blog-content"
import { MarkdownContent } from "@/components/blog/markdown-content"

type Article = { slug: string; title: string; excerpt: string; category: string; image: string; alt: string; sections: { title: string; text: string }[]; content?: string; tags?: string[]; published: boolean; publishedAt?: string; seoTitle: string; seoDescription: string }
const input = "mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-normal outline-none focus:border-brand focus:ring-2 focus:ring-brand/10"
const card = "rounded-2xl border border-slate-200 bg-white shadow-sm"
const button = "rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium hover:bg-brand-soft focus-visible:outline-2 focus-visible:outline-brand"
const suggestions = ["Construction", "Technology", "Materials", "Project guides", "Company news"]
const slugify = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0,150)

export function ArticleEditor({ post }: { post?: Article }) {
  const [state, action, pending] = useActionState(saveArticle, { error: "" })
  const [title, setTitle] = useState(post?.title || "")
  const [slug, setSlug] = useState(post?.slug || "")
  const [slugEdited, setSlugEdited] = useState(!!post)
  const [excerpt, setExcerpt] = useState(post?.excerpt || "")
  const [content, setContent] = useState(post ? articleContent(post) : "")
  const [category, setCategory] = useState(post?.category || "Construction")
  const [tags, setTags] = useState<string[]>(post?.tags || [])
  const [tagInput, setTagInput] = useState("")
  const [image, setImage] = useState(post?.image || "")
  const [alt, setAlt] = useState(post?.alt || "")
  const [published, setPublished] = useState(post?.published || false)
  const [date, setDate] = useState(post?.publishedAt?.slice(0,16) || "")
  const [seoTitle, setSeoTitle] = useState(post?.seoTitle || "")
  const [seoDescription, setSeoDescription] = useState(post?.seoDescription || "")
  const [mode, setMode] = useState<"split" | "write" | "preview">("split")
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState("")
  const [uploadSuccess, setUploadSuccess] = useState(false)
  const [tagError, setTagError] = useState("")
  const [dragging, setDragging] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const textarea = useRef<HTMLTextAreaElement>(null)
  const preview = useRef<HTMLDialogElement>(null)
  const words = wordCount(content)
  const fingerprint = JSON.stringify({title,slug,excerpt,content,category,tags,image,alt,published,date,seoTitle,seoDescription})
  const [initial] = useState(fingerprint)
  const dirty = fingerprint !== initial
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => { if (dirty && !pending) event.preventDefault() }
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [dirty, pending])

  function format(prefix: string, suffix = "", line = false) {
    const area = textarea.current
    const start = area?.selectionStart ?? content.length
    const end = area?.selectionEnd ?? start
    const selected = content.slice(start,end)
    const insertion = line ? (start > 0 && content[start-1] !== "\n" ? "\n" : "") + (selected || "Text").split("\n").map((text,index) => `${prefix === "1. " ? `${index+1}. ` : prefix}${text}`).join("\n") : prefix + (selected || (prefix.startsWith("\n") ? "" : "text")) + suffix
    setContent(content.slice(0,start) + insertion + content.slice(end))
    if (mode === "preview") setMode("split")
    requestAnimationFrame(() => { textarea.current?.focus(); textarea.current?.setSelectionRange(start+insertion.length,start+insertion.length) })
  }
  function insertLink() {
    const url = window.prompt("Link URL (https://example.com or /services)", "https://")
    if (!url) return
    if (!safeLink(url) || url === "https://") { window.alert("Enter a valid website URL, site path, email or phone link."); return }
    format("[", `](${url.replace(/\(/g,"%28").replace(/\)/g,"%29")})`)
  }
  function addTags() {
    const added = [...new Set([...tags,...tagInput.split(",").map(tag=>tag.trim()).filter(Boolean)])]
    if (added.length>15 || added.some(tag=>tag.length>40)) { setTagError("Use up to 15 tags of 40 characters each."); return }
    setTags(added); setTagInput(""); setTagError("")
  }
  async function upload(file?: File) {
    if (!file) return
    if (file.size>5*1024*1024 || !["image/jpeg","image/png","image/webp"].includes(file.type)) { setUploadError("Choose a JPG, PNG or WebP smaller than 5 MB."); setUploadSuccess(false); return }
    setUploading(true); setUploadError(""); setUploadSuccess(false)
    try {
      const response = await fetch("/api/admin/blog-image", { method: "POST", headers: { "Content-Type": file.type }, body: file })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || "Upload failed.")
      setImage(result.url)
      setUploadSuccess(true)
    } catch (error) { setUploadError(error instanceof Error ? error.message : "Upload failed. Please try again.") }
    finally { setUploading(false) }
  }
  function leave(event?: React.MouseEvent) {
    if (dirty && !window.confirm("Discard your unsaved changes?")) { event?.preventDefault(); return false }
    return true
  }
  const tools: [string,string,string?,boolean?][] = [["H1","# ","",true],["H2","## ","",true],["H3","### ","",true],["Bold","**","**"],["Italic","*","*"],["Strike","~~","~~"],["Bullets","- ","",true],["Numbers","1. ","",true],["Quote","> ","",true],["Code","`","`"]]
  const allTags = [...new Set([...tags,...tagInput.split(",").map(tag=>tag.trim()).filter(Boolean)])]

  return <>
    <form action={action}>
      <input type="hidden" name="original" value={post?.slug || ""} />
      <input type="hidden" name="content" value={content} />
      <input type="hidden" name="tags" value={allTags.join(",")} />
      <input type="hidden" name="publishedAt" value={date ? `${date}:00Z` : ""} />
      <header className="mb-8 flex flex-wrap items-center justify-between gap-5 border-b border-slate-200 pb-6">
        <div className="flex items-center gap-4"><Link href="/admin" onClick={leave} aria-label="Back to articles" className={button}><ArrowLeft className="size-5" /></Link><div><p className="text-xs text-slate-500">Journal / {post ? "Edit story" : "Create story"}</p><h1 className="mt-1 max-w-xl truncate text-xl font-semibold">{title || "Untitled story"}</h1><span className="mt-2 inline-block rounded-full bg-brand-soft px-2.5 py-1 text-xs text-brand">{published ? (date && new Date(`${date}:00Z`) > new Date() ? "Scheduled" : "Published on save") : "Draft"}</span></div></div>
        <div className="flex flex-wrap items-center gap-3"><button type="button" onClick={()=>preview.current?.showModal()} className={button}><Eye className="mr-2 inline size-4" />Preview</button><Link href="/admin" onClick={leave} className="px-2 text-sm text-slate-500">Discard</Link><button disabled={pending || uploading} className="rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">{pending ? "Saving..." : published ? "Save & publish" : "Save draft"}</button></div>
      </header>
      {state.error && <p role="alert" className="mb-6 rounded-xl bg-red-50 p-4 text-red-800">{state.error}</p>}
      <div className="grid items-start gap-7 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-7">
          <section className={card}><div className="flex items-center gap-3 border-b border-slate-100 p-6"><FileText className="size-5 text-brand" /><div><h2 className="font-semibold">Story essentials</h2><p className="mt-1 text-xs text-slate-500">Your headline, introduction and public URL</p></div></div><div className="space-y-5 p-6">
            <label className="block text-sm font-medium">Article title <span className="float-right text-xs font-normal text-slate-400">{title.length} characters</span><input name="title" required maxLength={2000} value={title} onChange={e=>{setTitle(e.target.value); if (!slugEdited) setSlug(slugify(e.target.value))}} placeholder="The story behind your next project" className={input} /></label>
            <label className="block text-sm font-medium">Short excerpt<textarea name="excerpt" required maxLength={2000} rows={3} value={excerpt} onChange={e=>setExcerpt(e.target.value)} placeholder="A short summary for article cards and search results." className={input} /></label>
            <label className="block rounded-xl bg-slate-50 p-4 text-sm text-slate-500"><span className="flex flex-wrap items-center gap-1"><span>Public URL: /news/</span><input aria-label="URL slug" name="slug" required maxLength={150} pattern="[a-z0-9]+(-[a-z0-9]+)*" readOnly={!!post} value={slug} onChange={e=>{setSlug(e.target.value);setSlugEdited(true)}} className="min-w-40 flex-1 border-b border-slate-300 bg-transparent p-1 text-slate-800 outline-brand" placeholder="your-story" /></span>{post && <span className="mt-2 block text-xs">Existing article URLs stay fixed.</span>}</label>
          </div></section>
          <section className={card}><div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-6"><div className="flex items-center gap-3"><BookOpen className="size-5 text-brand" /><div><h2 className="font-semibold">Article content</h2><p className="mt-1 text-xs text-slate-500">Markdown with a live reading preview</p></div></div><div role="group" aria-label="Editor view" className="flex rounded-full bg-slate-100 p-1">{(["split","write","preview"] as const).map(view=><button key={view} type="button" aria-pressed={mode===view} onClick={()=>setMode(view)} className={`rounded-full px-3 py-1.5 text-xs font-medium ${mode===view ? "bg-white shadow-sm text-brand" : "text-slate-600"}`}>{view === "split" ? "Split view" : view === "write" ? "Write" : "Preview"}</button>)}</div></div>
            <div role="toolbar" aria-label="Article formatting" className="flex flex-wrap gap-2 border-b border-slate-100 p-4">{tools.map(([label,prefix,suffix,line])=><button key={label} type="button" title={label} onMouseDown={e=>e.preventDefault()} onClick={()=>format(prefix,suffix,line)} className={button}>{label}</button>)}<button type="button" onMouseDown={e=>e.preventDefault()} onClick={()=>format("\n\n---\n\n", "")} className={button}>Divider</button><button type="button" onMouseDown={e=>e.preventDefault()} onClick={insertLink} className={button}>Link</button><button type="button" onClick={()=>format("\n| Column | Column |\n| --- | --- |\n| Value | Value |\n", "")} className={button}>Table</button></div>
            <div className={`grid gap-5 p-6 ${mode === "split" ? "lg:grid-cols-2" : ""}`}>
              {mode !== "preview" && <div><label htmlFor="article-content" className="mb-3 block text-xs font-medium text-slate-500">Writing editor <span className="float-right">Ctrl+B / Ctrl+I</span></label><textarea id="article-content" ref={textarea} maxLength={150000} value={content} onChange={e=>setContent(e.target.value)} onKeyDown={e=>{if ((e.ctrlKey || e.metaKey) && ["b","i"].includes(e.key.toLowerCase())) { e.preventDefault(); const mark=e.key.toLowerCase()==="b"?"**":"*"; format(mark,mark) }}} placeholder={'Start with an introduction.\n\n## Section headline\nTell the story of your project.\n\n- Key detail\n- Another detail\n\n> An insight worth sharing'} className="min-h-[560px] w-full resize-y rounded-xl border border-slate-200 bg-slate-50/50 p-5 font-mono text-sm leading-7 outline-none focus:border-brand focus:ring-2 focus:ring-brand/10" /></div>}
              {mode !== "write" && <div><p className="mb-3 text-xs font-medium text-brand">Live reading preview</p><div className="min-h-[560px] overflow-auto rounded-xl border border-slate-200 p-5">{content.trim() ? <MarkdownContent content={content} /> : <div className="py-32 text-center text-slate-400"><FileText className="mx-auto mb-4 size-10" /><p className="text-sm">Your live preview will appear here.</p></div>}</div></div>}
            </div><div className="flex flex-wrap justify-between gap-3 border-t border-slate-100 px-6 py-4 text-xs text-slate-500"><span>Headings, bold, italic, lists, quotes, links, tables and code</span><span>{words} words / {content.length} characters</span></div>
          </section>
        </div>
        <aside className="space-y-7">
          <section className={card}><h2 className="flex items-center gap-3 border-b border-slate-100 p-6 font-semibold"><ImagePlus className="size-5 text-brand" />Cover image</h2><div className="space-y-4 p-6">
            <label onDragOver={e=>{e.preventDefault();setDragging(true)}} onDragLeave={()=>setDragging(false)} onDrop={e=>{e.preventDefault();setDragging(false);if (!uploading) void upload(e.dataTransfer.files[0])}} className={`relative flex min-h-48 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed text-center ${dragging ? "border-brand bg-brand-soft" : "border-slate-200 bg-slate-50"}`}>
              {image && validCover(image) ? <img src={image} alt={alt || "Cover preview"} className="aspect-[16/10] w-full object-cover" /> : <div className="p-6"><Upload className="mx-auto mb-4 size-7 text-brand" /><span className="block text-sm font-medium">Upload cover photo</span><span className="mt-2 block text-xs text-slate-500">Drop an image or browse. JPG, PNG, WebP up to 5 MB.</span></div>}
              <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" aria-label="Upload cover image" disabled={uploading} onChange={e=>{void upload(e.target.files?.[0]);e.target.value=""}} className="absolute inset-0 size-full cursor-pointer opacity-0 focus:opacity-100" />
            </label>
            <button type="button" disabled={uploading} onClick={()=>fileInput.current?.click()} className={`${button} flex w-full items-center justify-center gap-2 disabled:opacity-50`}><Upload className="size-4 text-brand" />{uploading ? "Uploading cover..." : image ? "Change cover image" : "Choose cover image"}</button>
            {uploading && <p role="status" className="text-sm text-brand">Uploading cover...</p>}
            {uploadSuccess && !uploading && <p role="status" className="rounded-lg bg-green-50 p-2.5 text-xs text-green-800">Cover uploaded. Click <strong>{published ? "Save & publish" : "Save draft"}</strong> to apply it to this article.</p>}
            {uploadError && <p role="alert" className="text-sm text-red-700">{uploadError}</p>}
            <label className="block text-xs font-medium text-slate-600">Or use an existing image path / Unsplash URL<input name="image" required maxLength={2000} value={image} onChange={e=>{setImage(e.target.value);setUploadSuccess(false)}} className={input} placeholder="/service-img/mep-01.jpg" /></label>
            <label className="block text-sm font-medium">Image description<input name="alt" required maxLength={2000} value={alt} onChange={e=>setAlt(e.target.value)} className={input} placeholder="Describe the cover for screen readers" /></label>
          </div></section>
          <section className={card}><h2 className="flex items-center gap-3 border-b border-slate-100 p-6 font-semibold"><Tags className="size-5 text-brand" />Story settings</h2><div className="space-y-5 p-6">
            <label className="block text-sm font-medium">Category / topic<input name="category" required maxLength={100} value={category} onChange={e=>setCategory(e.target.value)} className={input} /></label><div className="flex flex-wrap gap-2">{suggestions.map(item=><button type="button" key={item} onClick={()=>setCategory(item)} aria-pressed={category===item} className={`rounded-full px-2.5 py-1 text-xs ${category===item ? "bg-brand text-white" : "bg-slate-100 text-slate-600"}`}>{item}</button>)}</div>
            <div><label htmlFor="tag-input" className="text-sm font-medium">Tags</label><div className="mt-2 flex flex-wrap gap-2">{tags.map(tag=><span key={tag} className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-3 py-1 text-xs text-brand">{tag}<button type="button" aria-label={`Remove tag ${tag}`} onClick={()=>setTags(tags.filter(value=>value!==tag))}><X className="size-3.5" /></button></span>)}</div><div className="flex items-end gap-2"><input id="tag-input" value={tagInput} onChange={e=>setTagInput(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();addTags()}}} placeholder="Add tags, separated by commas" className={input} /><button type="button" onClick={addTags} className={button}>Add</button></div><p className="mt-2 text-xs text-slate-500">Up to 15 tags. Readers can search by tag.</p>{tagError && <p role="alert" className="mt-2 text-xs text-red-700">{tagError}</p>}</div>
            <label className="flex items-center justify-between rounded-xl bg-slate-50 p-4 text-sm font-medium">Published &amp; active<input type="checkbox" name="published" checked={published} onChange={e=>setPublished(e.target.checked)} className="size-5 accent-brand" /></label>
            <label className="block text-sm font-medium">Publication date (UTC)<input type="datetime-local" value={date} onChange={e=>setDate(e.target.value)} className={input} /><span className="mt-2 block text-xs font-normal text-slate-500">Leave blank for now. A future date schedules a published article.</span></label>
            <dl className="space-y-3 rounded-xl border border-slate-100 p-4 text-sm"><div className="flex justify-between"><dt className="text-slate-500">Reading time</dt><dd>{readMinutes(content)} min read</dd></div><div className="flex justify-between"><dt className="text-slate-500">Total words</dt><dd>{words}</dd></div></dl>
          </div></section>
          <section className={`${card} p-6`}><h2 className="font-semibold">Search appearance</h2><label className="mt-5 block text-sm font-medium">SEO title<input name="seoTitle" maxLength={70} value={seoTitle} onChange={e=>setSeoTitle(e.target.value)} className={input} /><span className="text-xs text-slate-500">{seoTitle.length}/70</span></label><label className="mt-4 block text-sm font-medium">SEO description<textarea name="seoDescription" maxLength={170} rows={3} value={seoDescription} onChange={e=>setSeoDescription(e.target.value)} className={input} /><span className="text-xs text-slate-500">{seoDescription.length}/170</span></label><div className="mt-5 border-t border-slate-100 pt-4"><p className="break-words text-lg text-brand">{seoTitle || title || "Article title"}</p><p className="mt-2 break-words text-sm text-slate-500">{seoDescription || excerpt || "Your summary appears here."}</p></div></section>
          <section className="rounded-2xl bg-brand p-6 text-white"><h2 className="flex items-center gap-2 font-semibold"><Eye className="size-5" />Full reading preview</h2><p className="mt-3 text-sm leading-6 text-white/80">See the headline, cover and formatted story together before saving.</p><button type="button" onClick={()=>preview.current?.showModal()} className="mt-5 w-full rounded-xl bg-white px-4 py-3 text-sm font-medium text-brand">Open full-screen preview</button></section>
        </aside>
      </div>
    </form>
    <dialog ref={preview} aria-labelledby="preview-heading" className="fixed inset-0 m-auto max-h-[95dvh] w-[min(1100px,95vw)] max-w-none overflow-auto rounded-2xl bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-900/60"><div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4"><h2 id="preview-heading" className="font-semibold">Reading preview (unsaved)</h2><button type="button" onClick={()=>preview.current?.close()} aria-label="Close preview" className={button}><X className="size-5" /></button></div><article className="mx-auto max-w-3xl px-6 py-10"><p className="text-sm font-medium text-brand">{category} / {readMinutes(content)} min read</p><h1 className="mt-4 text-4xl font-semibold leading-tight">{title || "Untitled story"}</h1><p className="mt-5 text-lg leading-8 text-slate-600">{excerpt}</p>{image && validCover(image) && <img src={image} alt={alt} className="my-8 aspect-[16/10] w-full rounded-xl object-cover" />}<MarkdownContent content={content} /><div className="mt-8 flex flex-wrap gap-2">{allTags.map(tag=><span key={tag} className="rounded-full bg-brand-soft px-3 py-1 text-xs text-brand">{tag}</span>)}</div></article></dialog>
  </>
}
