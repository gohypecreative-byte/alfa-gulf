"use client"

/* eslint-disable @next/next/no-img-element -- Media library previews use validated uploaded WebP routes. */
import { useEffect, useRef, useState } from "react"
import { Search, Upload, X, Check } from "lucide-react"
import type { InternalLinkOption } from "@/lib/blog-links"
import { safeLink } from "@/lib/blog-content"

export type MediaAsset = {
  id: string
  url: string
  alt: string
  caption: string
  decorative: boolean
  filename: string
  width: number | null
  height: number | null
  byteSize: number | null
  createdAt: string
}

const inputCls = "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/10"
const btnCls = "rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium hover:bg-brand-soft focus-visible:outline-2 focus-visible:outline-brand"

export function MediaLibraryModal({
  open,
  mode,
  onClose,
  onSelect,
}: {
  open: boolean
  mode: "cover" | "inline"
  onClose: () => void
  onSelect: (payload: { url: string; alt: string; caption: string; decorative: boolean; widthPct: number }) => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const [images, setImages] = useState<MediaAsset[]>([])
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState("")
  const [selected, setSelected] = useState<MediaAsset | null>(null)
  const [alt, setAlt] = useState("")
  const [caption, setCaption] = useState("")
  const [decorative, setDecorative] = useState(false)
  const [widthPct, setWidthPct] = useState(100)

  async function loadImages() {
    setLoading(true)
    setError("")
    try {
      const res = await fetch("/api/admin/blog-images")
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Could not load media library.")
      setImages(data.images || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load media library.")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
      void loadImages()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  function pick(asset: MediaAsset) {
    setSelected(asset)
    setAlt(asset.alt || "")
    setCaption(asset.caption || "")
    setDecorative(Boolean(asset.decorative))
    setWidthPct(100)
  }

  async function handleUpload(file?: File) {
    if (!file) return
    if (file.size > 5 * 1024 * 1024 || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Choose a JPG, PNG or WebP smaller than 5 MB.")
      return
    }
    setUploading(true)
    setError("")
    try {
      const res = await fetch("/api/admin/blog-image", {
        method: "POST",
        headers: {
          "Content-Type": file.type,
          "x-file-name": encodeURIComponent(file.name),
        },
        body: file,
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Upload failed.")
      const created: MediaAsset = {
        id: data.id,
        url: data.url,
        alt: data.alt || "",
        caption: data.caption || "",
        decorative: Boolean(data.decorative),
        filename: file.name,
        width: data.width,
        height: data.height,
        byteSize: data.byteSize,
        createdAt: new Date().toISOString(),
      }
      setImages(prev => [created, ...prev])
      pick(created)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.")
    } finally {
      setUploading(false)
    }
  }

  async function confirmSelection() {
    if (!selected) return
    if (!decorative && !alt.trim()) {
      setError("Add alt text or explicitly mark this image as decorative.")
      return
    }
    // Persist metadata updates on the library asset (best-effort)
    void fetch("/api/admin/blog-images", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: selected.id, alt, caption, decorative }),
    })
    onSelect({ url: selected.url, alt: decorative ? "" : alt.trim(), caption: caption.trim(), decorative, widthPct })
    onClose()
  }

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="media-lib-title"
      className="fixed inset-0 m-auto max-h-[90dvh] w-[min(980px,95vw)] max-w-none overflow-hidden rounded-2xl bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-900/60"
    >
      <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
        <div>
          <h2 id="media-lib-title" className="text-lg font-semibold">
            {mode === "cover" ? "Select cover image" : "Insert image from media library"}
          </h2>
          <p className="text-xs text-slate-500">Upload a new JPG/PNG/WebP (compressed to WebP) or reuse an uploaded asset.</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close media library" className={btnCls}>
          <X className="size-4" />
        </button>
      </div>
      <div className="grid max-h-[calc(90dvh-76px)] gap-0 overflow-auto md:grid-cols-[1fr_300px]">
        <div className="space-y-4 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button type="button" disabled={uploading} onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50">
              <Upload className="size-4" />
              {uploading ? "Uploading..." : "Upload new image"}
            </button>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={e => { void handleUpload(e.target.files?.[0]); e.target.value = "" }} />
            <span className="text-xs text-slate-500">{images.length} image(s) in library</span>
          </div>
          {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-xs text-red-800">{error}</p>}
          {loading ? (
            <p className="py-12 text-center text-sm text-slate-500">Loading library...</p>
          ) : images.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-200 py-12 text-center text-sm text-slate-500">No uploaded images yet.</p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {images.map(asset => {
                const isSelected = selected?.id === asset.id
                return (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => pick(asset)}
                    className={`group relative overflow-hidden rounded-xl border-2 text-left transition ${isSelected ? "border-brand ring-2 ring-brand/20" : "border-slate-200 hover:border-brand/50"}`}
                  >
                    <div className="relative aspect-[16/10] bg-slate-100">
                      <img src={`${asset.url}?w=480`} alt={asset.alt || asset.filename || "Library image"} loading="lazy" className="size-full object-cover" />
                      {isSelected && <span className="absolute right-2 top-2 rounded-full bg-brand p-1 text-white"><Check className="size-3.5" /></span>}
                    </div>
                    <div className="p-2 text-[11px] text-slate-600">
                      <p className="truncate font-medium text-slate-800">{asset.filename || asset.id.slice(0, 8)}</p>
                      <p>{asset.width && asset.height ? `${asset.width}×${asset.height}` : "WebP"}{asset.byteSize ? ` · ${Math.round(asset.byteSize / 1024)} KB` : ""}</p>
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>
        <aside className="border-t border-slate-200 bg-slate-50 p-5 md:border-l md:border-t-0">
          {selected ? (
            <div className="space-y-4">
              <img src={selected.url} alt={alt || "Selected preview"} className="aspect-[16/10] w-full rounded-lg bg-white object-cover" />
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <input type="checkbox" checked={decorative} onChange={e => setDecorative(e.target.checked)} className="size-4 accent-brand" />
                Decorative image (empty alt=&quot;&quot;)
              </label>
              {!decorative && (
                <label className="block text-xs font-medium text-slate-700">
                  Alt text (accessibility)
                  <input value={alt} onChange={e => setAlt(e.target.value)} className={inputCls} placeholder="Describe what the image shows" />
                </label>
              )}
              <label className="block text-xs font-medium text-slate-700">
                Caption (optional)
                <input value={caption} onChange={e => setCaption(e.target.value)} className={inputCls} placeholder="Shown below the image" />
              </label>
              {mode === "inline" && (
                <label className="block text-xs font-medium text-slate-700">
                  Display width: {widthPct}%
                  <select value={widthPct} onChange={e => setWidthPct(Number(e.target.value))} className={inputCls}>
                    <option value={100}>Full width (100%)</option>
                    <option value={75}>Large (75%)</option>
                    <option value={50}>Medium (50%)</option>
                    <option value={25}>Small (25%)</option>
                  </select>
                </label>
              )}
              <button type="button" onClick={confirmSelection} className="w-full rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white">
                {mode === "cover" ? "Use as cover image" : "Insert into article"}
              </button>
            </div>
          ) : (
            <p className="py-10 text-center text-xs text-slate-500">Select an image to edit alt text, caption, and insert it.</p>
          )}
        </aside>
      </div>
    </dialog>
  )
}

export function LinkInsertModal({
  open,
  initialText,
  options,
  onClose,
  onInsert,
}: {
  open: boolean
  initialText: string
  options: InternalLinkOption[]
  onClose: () => void
  onInsert: (payload: { text: string; href: string; newTab: boolean }) => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [text, setText] = useState(initialText)
  const [href, setHref] = useState("https://")
  const [newTab, setNewTab] = useState(false)
  const [query, setQuery] = useState("")
  const [error, setError] = useState("")

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) {
      setText(initialText)
      setHref("")
      setNewTab(false)
      setQuery("")
      setError("")
      dialog.showModal()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open, initialText])

  const filtered = options
    .filter(opt => `${opt.title} ${opt.href} ${opt.group}`.toLowerCase().includes(query.trim().toLowerCase()))
    .slice(0, 12)

  function submit() {
    const cleanHref = href.trim()
    if (!cleanHref || !safeLink(cleanHref)) {
      setError("Enter a valid internal path (/services/...) or HTTPS URL.")
      return
    }
    onInsert({ text: text.trim() || cleanHref, href: cleanHref, newTab })
    onClose()
  }

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="link-modal-title"
      className="fixed inset-0 m-auto max-h-[85dvh] w-[min(560px,94vw)] max-w-none overflow-auto rounded-2xl bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-900/60"
    >
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
        <h2 id="link-modal-title" className="font-semibold">Insert link</h2>
        <button type="button" onClick={onClose} aria-label="Close link dialog" className={btnCls}>
          <X className="size-4" />
        </button>
      </div>
      <div className="space-y-4 p-5">
        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-xs text-red-800">{error}</p>}
        <label className="block text-xs font-medium text-slate-700">
          Link text
          <input value={text} onChange={e => setText(e.target.value)} className={inputCls} placeholder="Explore MEP services" />
        </label>
        <label className="block text-xs font-medium text-slate-700">
          URL or internal path
          <input value={href} onChange={e => setHref(e.target.value)} className={inputCls} placeholder="/services/construction/mep-services or https://..." />
        </label>
        <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
          <input type="checkbox" checked={newTab} onChange={e => setNewTab(e.target.checked)} className="size-4 accent-brand" />
          Open in a new tab (`target=&quot;_blank&quot;`)
        </label>
        <div className="border-t border-slate-100 pt-4">
          <p className="mb-2 text-xs font-medium text-slate-600">Search internal pages &amp; articles</p>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-3 size-4 text-slate-400" />
            <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search services, pages or stories..." className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-brand" />
          </div>
          <div className="mt-2 max-h-48 divide-y divide-slate-100 overflow-auto rounded-xl border border-slate-200">
            {filtered.map(opt => (
              <button
                key={opt.href}
                type="button"
                onClick={() => {
                  setHref(opt.href)
                  if (!text.trim()) setText(opt.title)
                  setError("")
                }}
                className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-xs hover:bg-brand-soft"
              >
                <span className="min-w-0">
                  <span className="block truncate font-medium text-slate-800">{opt.title}</span>
                  <span className="block truncate text-slate-500">{opt.href}</span>
                </span>
                <span className="shrink-0 rounded bg-slate-100 px-2 py-0.5 text-[10px] text-slate-600">{opt.group}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className={btnCls}>Cancel</button>
          <button type="button" onClick={submit} className="rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white">Insert link</button>
        </div>
      </div>
    </dialog>
  )
}
