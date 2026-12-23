"use client"

export default function BlogError({ reset }: { reset: () => void }) {
  return <div className="site-container py-40"><h1 className="text-3xl font-medium">The journal is temporarily unavailable</h1><p className="mt-4 text-slate-600">Please try loading the articles again.</p><button onClick={reset} className="mt-6 rounded-md bg-brand px-5 py-3 text-white">Try again</button></div>
}
