"use client"

import { useState } from "react"
import { Check, Copy, Share2 } from "lucide-react"

export function ShareButtons({ url, title }: { url: string; title: string }) {
  const [copied, setCopied] = useState(false)
  const encodedUrl = encodeURIComponent(url)
  const encodedTitle = encodeURIComponent(title)

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Ignore clipboard failure
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="Share this article">
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
        <Share2 className="size-3.5" />Share:
      </span>
      <a
        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-brand-soft hover:text-brand focus-visible:outline-2 focus-visible:outline-brand"
      >
        LinkedIn
      </a>
      <a
        href={`https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`}
        target="_blank"
        rel="noopener noreferrer"
        className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-brand-soft hover:text-brand focus-visible:outline-2 focus-visible:outline-brand"
      >
        X
      </a>
      <a
        href={`https://wa.me/?text=${encodedTitle}%20${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-brand-soft hover:text-brand focus-visible:outline-2 focus-visible:outline-brand"
      >
        WhatsApp
      </a>
      <button
        type="button"
        onClick={copyLink}
        className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-brand-soft hover:text-brand focus-visible:outline-2 focus-visible:outline-brand"
      >
        {copied ? <><Check className="size-3.5 text-green-600" />Copied</> : <><Copy className="size-3.5" />Copy link</>}
      </button>
    </div>
  )
}
