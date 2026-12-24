import Link from "next/link"
import { BarChart3, Globe2, TrendingUp } from "lucide-react"
import type { AnalyticsReport, DateRangeKey } from "@/lib/analytics"

const RANGES: Array<{ key: DateRangeKey; label: string }> = [
  { key: "7d", label: "7 days" },
  { key: "28d", label: "28 days" },
  { key: "90d", label: "90 days" },
]

function formatInteger(value: number) {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(value)
}

function formatPercent(ratio: number) {
  return `${(ratio * 100).toFixed(1)}%`
}

function formatDuration(seconds: number) {
  if (seconds < 60) return `${Math.round(seconds)}s`
  const mins = Math.floor(seconds / 60)
  const secs = Math.round(seconds % 60)
  return `${mins}m ${secs}s`
}

function formatPosition(position: number) {
  return position > 0 ? position.toFixed(1) : "—"
}

function StatusBadge({ status }: { status: "connected" | "unconfigured" | "error" }) {
  if (status === "connected") {
    return (
      <span className="rounded-full border border-green-200 bg-green-50 px-2.5 py-0.5 text-[11px] font-medium text-green-700">
        Connected
      </span>
    )
  }
  if (status === "error") {
    return (
      <span className="rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-[11px] font-medium text-red-700">
        Connection error
      </span>
    )
  }
  return (
    <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
      Data unavailable
    </span>
  )
}

function MetricCard({
  label,
  value,
  sublabel,
  unavailable,
}: {
  label: string
  value: string
  sublabel: string
  unavailable: boolean
}) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
      <p className="text-[11px] font-medium uppercase tracking-wide text-slate-600">{label}</p>
      <p className={`mt-2 text-2xl font-semibold tabular-nums ${unavailable ? "text-slate-500" : "text-slate-900"}`}>
        {value}
      </p>
      <p className="mt-1 text-xs text-slate-600">{sublabel}</p>
    </div>
  )
}

export function AdminAnalyticsPanel({ report }: { report: AnalyticsReport }) {
  const gaConnected = report.ga4.status === "connected"
  const gscConnected = report.gsc.status === "connected"

  return (
    <section aria-labelledby="analytics-heading" className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <BarChart3 className="mt-0.5 size-5 shrink-0 text-brand" />
          <div>
            <h2 id="analytics-heading" className="text-sm font-semibold text-slate-900">
              Analytics &amp; Search Console
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              {report.dateRange.label}: {report.dateRange.startDate} to {report.dateRange.endDate} (UTC). Missing credentials or API errors are shown as unavailable, never as zero.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5" role="group" aria-label="Reporting date range">
            {RANGES.map((item) => {
              const active = report.dateRange.key === item.key
              return (
                <Link
                  key={item.key}
                  href={`/admin?range=${item.key}`}
                  aria-current={active ? "true" : undefined}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${active ? "bg-white text-brand shadow-xs" : "text-slate-600 hover:text-slate-900"}`}
                >
                  {item.label}
                </Link>
              )
            })}
          </div>
        </div>
      </div>

      {/* Source status row */}
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 px-3.5 py-2.5 text-xs">
          <span className="inline-flex items-center gap-2 font-medium text-slate-800">
            <TrendingUp className="size-4 text-brand" />
            GA4 Data API
            {report.gaTagConfigured && <span className="rounded bg-brand-soft px-1.5 py-0.5 text-[10px] font-medium text-brand">Tag active</span>}
          </span>
          <StatusBadge status={report.ga4.status} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 px-3.5 py-2.5 text-xs">
          <span className="inline-flex items-center gap-2 font-medium text-slate-800">
            <Globe2 className="size-4 text-brand" />
            Search Console API
          </span>
          <StatusBadge status={report.gsc.status} />
        </div>
      </div>

      {/* KPI cards */}
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
        <MetricCard
          label="Views"
          value={gaConnected && report.ga4.status === "connected" ? formatInteger(report.ga4.data.views) : "Unavailable"}
          sublabel={gaConnected ? "GA4 page views" : "GA4 not connected"}
          unavailable={!gaConnected}
        />
        <MetricCard
          label="Engagement"
          value={gaConnected && report.ga4.status === "connected" ? formatPercent(report.ga4.data.engagementRate) : "Unavailable"}
          sublabel={
            gaConnected && report.ga4.status === "connected"
              ? `${formatInteger(report.ga4.data.engagedSessions)} engaged · ${formatDuration(report.ga4.data.averageSessionDuration)} avg`
              : "GA4 not connected"
          }
          unavailable={!gaConnected}
        />
        <MetricCard
          label="Organic sessions"
          value={gaConnected && report.ga4.status === "connected" ? formatInteger(report.ga4.data.organicSessions) : "Unavailable"}
          sublabel={gaConnected ? "Organic Search channel" : "GA4 not connected"}
          unavailable={!gaConnected}
        />
        <MetricCard
          label="Clicks"
          value={gscConnected && report.gsc.status === "connected" ? formatInteger(report.gsc.data.clicks) : "Unavailable"}
          sublabel={gscConnected ? "Search Console web" : "GSC not connected"}
          unavailable={!gscConnected}
        />
        <MetricCard
          label="Impressions"
          value={gscConnected && report.gsc.status === "connected" ? formatInteger(report.gsc.data.impressions) : "Unavailable"}
          sublabel={gscConnected ? "Search Console web" : "GSC not connected"}
          unavailable={!gscConnected}
        />
        <MetricCard
          label="CTR"
          value={gscConnected && report.gsc.status === "connected" ? formatPercent(report.gsc.data.ctr) : "Unavailable"}
          sublabel={gscConnected ? "Clicks / impressions" : "GSC not connected"}
          unavailable={!gscConnected}
        />
        <MetricCard
          label="Avg position"
          value={gscConnected && report.gsc.status === "connected" ? formatPosition(report.gsc.data.position) : "Unavailable"}
          sublabel={
            gscConnected && report.gsc.status === "connected"
              ? report.gsc.data.impressions > 0
                ? "Lower is better"
                : "No impressions in range"
              : "GSC not connected"
          }
          unavailable={!gscConnected}
        />
      </div>

      {/* Diagnostic notes when unconfigured or erroring */}
      {(report.ga4.status !== "connected" || report.gsc.status !== "connected") && (
        <div className="mt-4 space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700">
          {report.ga4.status === "unconfigured" && (
            <p>
              <strong>GA4 setup required:</strong> configure server-side env vars{" "}
              <code className="rounded bg-white px-1.5 py-0.5 text-[11px]">{report.ga4.missingEnv.join(", ")}</code>.
            </p>
          )}
          {report.ga4.status === "error" && (
            <p className="text-red-700">
              <strong>GA4 error:</strong> {report.ga4.message}
            </p>
          )}
          {report.gsc.status === "unconfigured" && (
            <p>
              <strong>Search Console setup required:</strong> configure server-side env vars{" "}
              <code className="rounded bg-white px-1.5 py-0.5 text-[11px]">{report.gsc.missingEnv.join(", ")}</code>.
            </p>
          )}
          {report.gsc.status === "error" && (
            <p className="text-red-700">
              <strong>Search Console error:</strong> {report.gsc.message}
            </p>
          )}
        </div>
      )}

      {/* Top /news pages when either API is connected */}
      {((report.ga4.status === "connected" && report.ga4.data.pages.length > 0) ||
        (report.gsc.status === "connected" && report.gsc.data.pages.length > 0)) && (
        <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-3 py-2 font-medium">Page</th>
                <th className="px-3 py-2 text-right font-medium">Views</th>
                <th className="px-3 py-2 text-right font-medium">Engagement</th>
                <th className="px-3 py-2 text-right font-medium">Clicks</th>
                <th className="px-3 py-2 text-right font-medium">Impressions</th>
                <th className="px-3 py-2 text-right font-medium">CTR</th>
                <th className="px-3 py-2 text-right font-medium">Avg pos</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {buildMergedRows(report).map((row) => (
                <tr key={row.path} className="hover:bg-slate-50/70">
                  <td className="max-w-xs truncate px-3 py-2 font-medium text-slate-800">{row.path}</td>
                  <td className="px-3 py-2 text-right tabular-nums text-slate-700">{row.views !== null ? formatInteger(row.views) : "—"}</td>
                  <td className="px-3 py-2 text-right tabular-nums text-slate-700">{row.engagementRate !== null ? formatPercent(row.engagementRate) : "—"}</td>
                  <td className="px-3 py-2 text-right tabular-nums text-slate-700">{row.clicks !== null ? formatInteger(row.clicks) : "—"}</td>
                  <td className="px-3 py-2 text-right tabular-nums text-slate-700">{row.impressions !== null ? formatInteger(row.impressions) : "—"}</td>
                  <td className="px-3 py-2 text-right tabular-nums text-slate-700">{row.ctr !== null ? formatPercent(row.ctr) : "—"}</td>
                  <td className="px-3 py-2 text-right tabular-nums text-slate-700">{row.position !== null ? formatPosition(row.position) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

function buildMergedRows(report: AnalyticsReport) {
  const map = new Map<
    string,
    {
      path: string
      views: number | null
      engagementRate: number | null
      clicks: number | null
      impressions: number | null
      ctr: number | null
      position: number | null
    }
  >()

  if (report.ga4.status === "connected") {
    for (const p of report.ga4.data.pages) {
      map.set(p.pagePath, {
        path: p.pagePath,
        views: p.views,
        engagementRate: p.engagementRate,
        clicks: null,
        impressions: null,
        ctr: null,
        position: null,
      })
    }
  }
  if (report.gsc.status === "connected") {
    for (const p of report.gsc.data.pages) {
      let key = p.page
      try {
        const parsed = new URL(p.page)
        key = parsed.pathname + parsed.search
      } catch {
        // Keep raw value if not a full URL
      }
      const existing = map.get(key)
      if (existing) {
        existing.clicks = p.clicks
        existing.impressions = p.impressions
        existing.ctr = p.ctr
        existing.position = p.position
      } else {
        map.set(key, {
          path: key,
          views: null,
          engagementRate: null,
          clicks: p.clicks,
          impressions: p.impressions,
          ctr: p.ctr,
          position: p.position,
        })
      }
    }
  }
  return [...map.values()]
    .sort((a, b) => (b.views ?? 0) + (b.clicks ?? 0) - ((a.views ?? 0) + (a.clicks ?? 0)))
    .slice(0, 12)
}
