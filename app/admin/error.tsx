"use client"
export default function AdminError({ reset }: { reset: () => void }) {
  return <div className="rounded-xl bg-white p-8"><h1 className="text-2xl font-medium">Dashboard temporarily unavailable</h1><p className="mt-3 text-slate-600">Check that the database is connected and the dashboard migration has been applied.</p><button onClick={reset} className="mt-5 rounded-md bg-brand px-5 py-3 text-white">Try again</button></div>
}
