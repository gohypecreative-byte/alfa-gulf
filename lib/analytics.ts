import "server-only"
import { createSign } from "node:crypto"

export type DateRangeKey = "7d" | "28d" | "90d"

export type ResolvedDateRange = {
  key: DateRangeKey
  label: string
  days: number
  startDate: string
  endDate: string
}

export type Ga4PageMetrics = {
  pagePath: string
  views: number
  engagedSessions: number
  engagementRate: number
}

export type Ga4Summary = {
  views: number
  engagedSessions: number
  engagementRate: number
  averageSessionDuration: number
  organicSessions: number
  pages: Ga4PageMetrics[]
}

export type GscPageMetrics = {
  page: string
  clicks: number
  impressions: number
  ctr: number
  position: number
}

export type GscSummary = {
  clicks: number
  impressions: number
  ctr: number
  position: number
  pages: GscPageMetrics[]
}

export type MetricSourceResult<T> =
  | { status: "connected"; data: T }
  | { status: "unconfigured"; missingEnv: string[] }
  | { status: "error"; message: string }

export type AnalyticsReport = {
  dateRange: ResolvedDateRange
  gaTagConfigured: boolean
  ga4: MetricSourceResult<Ga4Summary>
  gsc: MetricSourceResult<GscSummary>
}

const TOKEN_URL = "https://oauth2.googleapis.com/token"
const SCOPES = [
  "https://www.googleapis.com/auth/analytics.readonly",
  "https://www.googleapis.com/auth/webmasters.readonly",
].join(" ")

type ServiceAccountCredentials = {
  clientEmail: string
  privateKey: string
}

type CachedToken = {
  accessToken: string
  expiresAtMs: number
}

let cachedToken: CachedToken | null = null

function formatIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10)
}

export function resolveDateRange(raw?: string): ResolvedDateRange {
  const key: DateRangeKey = raw === "7d" || raw === "90d" ? raw : "28d"
  const days = key === "7d" ? 7 : key === "90d" ? 90 : 28
  const end = new Date()
  end.setUTCHours(0, 0, 0, 0)
  // End yesterday UTC so full days are compared consistently across GA4 and GSC.
  end.setUTCDate(end.getUTCDate() - 1)
  const start = new Date(end)
  start.setUTCDate(start.getUTCDate() - (days - 1))
  return {
    key,
    label: `Last ${days} days`,
    days,
    startDate: formatIsoDate(start),
    endDate: formatIsoDate(end),
  }
}

function readServiceAccount(): { creds: ServiceAccountCredentials | null; missingEnv: string[] } {
  const jsonRaw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON?.trim()
  if (jsonRaw) {
    try {
      const parsed = JSON.parse(jsonRaw) as { client_email?: string; private_key?: string }
      if (parsed.client_email && parsed.private_key) {
        return {
          creds: {
            clientEmail: parsed.client_email,
            privateKey: parsed.private_key.replace(/\\n/g, "\n"),
          },
          missingEnv: [],
        }
      }
    } catch {
      return { creds: null, missingEnv: ["GOOGLE_SERVICE_ACCOUNT_JSON (invalid JSON)"] }
    }
  }

  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL?.trim()
  const key = process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY?.trim()
  if (email && key) {
    return {
      creds: {
        clientEmail: email,
        privateKey: key.replace(/\\n/g, "\n"),
      },
      missingEnv: [],
    }
  }

  const missing: string[] = []
  if (!email) missing.push("GOOGLE_SERVICE_ACCOUNT_EMAIL")
  if (!key) missing.push("GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY")
  return { creds: null, missingEnv: missing }
}

function base64Url(input: string | Buffer): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
}

async function getAccessToken(creds: ServiceAccountCredentials): Promise<string> {
  if (cachedToken && Date.now() < cachedToken.expiresAtMs - 60_000) {
    return cachedToken.accessToken
  }

  const nowSec = Math.floor(Date.now() / 1000)
  const header = base64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }))
  const payload = base64Url(
    JSON.stringify({
      iss: creds.clientEmail,
      scope: SCOPES,
      aud: TOKEN_URL,
      iat: nowSec,
      exp: nowSec + 3600,
    })
  )
  const unsigned = `${header}.${payload}`
  const signer = createSign("RSA-SHA256")
  signer.update(unsigned)
  signer.end()
  const signature = base64Url(signer.sign(creds.privateKey))
  const assertion = `${unsigned}.${signature}`

  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
    cache: "no-store",
  })

  if (!res.ok) {
    const body = await res.text().catch(() => "")
    throw new Error(`Google OAuth token request failed (HTTP ${res.status})${body ? `: ${body.slice(0, 160)}` : ""}`)
  }

  const data = (await res.json()) as { access_token?: string; expires_in?: number }
  if (!data.access_token) throw new Error("Google OAuth response did not include an access token.")
  cachedToken = {
    accessToken: data.access_token,
    expiresAtMs: Date.now() + (data.expires_in ?? 3600) * 1000,
  }
  return data.access_token
}

type Ga4Row = {
  dimensionValues?: Array<{ value?: string }>
  metricValues?: Array<{ value?: string }>
}

type Ga4Response = {
  rows?: Ga4Row[]
  error?: { message?: string }
}

function num(raw: string | undefined): number {
  const parsed = Number(raw)
  return Number.isFinite(parsed) ? parsed : 0
}

async function runGa4Report(propertyId: string, token: string, body: Record<string, unknown>): Promise<Ga4Response> {
  const res = await fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${encodeURIComponent(propertyId)}:runReport`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    cache: "no-store",
  })
  const json = (await res.json().catch(() => ({}))) as Ga4Response
  if (!res.ok) {
    throw new Error(json.error?.message || `GA4 Data API failed (HTTP ${res.status})`)
  }
  return json
}

async function fetchGa4Summary(range: ResolvedDateRange): Promise<MetricSourceResult<Ga4Summary>> {
  const propertyId = process.env.GA4_PROPERTY_ID?.trim()
  const { creds, missingEnv } = readServiceAccount()
  const missing = [...(propertyId ? [] : ["GA4_PROPERTY_ID"]), ...missingEnv]
  if (!propertyId || !creds) {
    return { status: "unconfigured", missingEnv: missing }
  }

  try {
    const token = await getAccessToken(creds)
    const dateRanges = [{ startDate: range.startDate, endDate: range.endDate }]

    const [totalsRes, organicRes, pagesRes] = await Promise.all([
      runGa4Report(propertyId, token, {
        dateRanges,
        metrics: [
          { name: "screenPageViews" },
          { name: "engagedSessions" },
          { name: "engagementRate" },
          { name: "averageSessionDuration" },
        ],
      }),
      runGa4Report(propertyId, token, {
        dateRanges,
        metrics: [{ name: "sessions" }],
        dimensionFilter: {
          filter: {
            fieldName: "sessionDefaultChannelGroup",
            stringFilter: { matchType: "EXACT", value: "Organic Search" },
          },
        },
      }),
      runGa4Report(propertyId, token, {
        dateRanges,
        dimensions: [{ name: "pagePath" }],
        metrics: [
          { name: "screenPageViews" },
          { name: "engagedSessions" },
          { name: "engagementRate" },
        ],
        dimensionFilter: {
          filter: {
            fieldName: "pagePath",
            stringFilter: { matchType: "BEGINS_WITH", value: "/news" },
          },
        },
        orderBys: [{ metric: { metricName: "screenPageViews" }, desc: true }],
        limit: 50,
      }),
    ])

    const totalMetrics = totalsRes.rows?.[0]?.metricValues
    const organicMetrics = organicRes.rows?.[0]?.metricValues
    const pages: Ga4PageMetrics[] = (pagesRes.rows || []).map((row) => ({
      pagePath: row.dimensionValues?.[0]?.value || "",
      views: num(row.metricValues?.[0]?.value),
      engagedSessions: num(row.metricValues?.[1]?.value),
      engagementRate: num(row.metricValues?.[2]?.value),
    }))

    return {
      status: "connected",
      data: {
        views: num(totalMetrics?.[0]?.value),
        engagedSessions: num(totalMetrics?.[1]?.value),
        engagementRate: num(totalMetrics?.[2]?.value),
        averageSessionDuration: num(totalMetrics?.[3]?.value),
        organicSessions: num(organicMetrics?.[0]?.value),
        pages,
      },
    }
  } catch (error) {
    return {
      status: "error",
      message: error instanceof Error ? error.message : "Failed to load GA4 Data API report.",
    }
  }
}

type GscRow = {
  keys?: string[]
  clicks?: number
  impressions?: number
  ctr?: number
  position?: number
}

type GscResponse = {
  rows?: GscRow[]
  error?: { message?: string }
}

async function queryGsc(siteUrl: string, token: string, body: Record<string, unknown>): Promise<GscResponse> {
  const endpoint = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`
  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    cache: "no-store",
  })
  const json = (await res.json().catch(() => ({}))) as GscResponse
  if (!res.ok) {
    throw new Error(json.error?.message || `Search Console API failed (HTTP ${res.status})`)
  }
  return json
}

async function fetchGscSummary(range: ResolvedDateRange): Promise<MetricSourceResult<GscSummary>> {
  const siteUrl = process.env.GSC_SITE_URL?.trim()
  const { creds, missingEnv } = readServiceAccount()
  const missing = [...(siteUrl ? [] : ["GSC_SITE_URL"]), ...missingEnv]
  if (!siteUrl || !creds) {
    return { status: "unconfigured", missingEnv: missing }
  }

  try {
    const token = await getAccessToken(creds)
    const [totalsRes, pagesRes] = await Promise.all([
      queryGsc(siteUrl, token, {
        startDate: range.startDate,
        endDate: range.endDate,
        type: "web",
        dataState: "final",
      }),
      queryGsc(siteUrl, token, {
        startDate: range.startDate,
        endDate: range.endDate,
        type: "web",
        dataState: "final",
        dimensions: ["page"],
        dimensionFilterGroups: [
          {
            filters: [
              { dimension: "page", operator: "contains", expression: "/news" },
            ],
          },
        ],
        rowLimit: 50,
      }),
    ])

    const totals = totalsRes.rows?.[0]
    const pages: GscPageMetrics[] = (pagesRes.rows || []).map((row) => ({
      page: row.keys?.[0] || "",
      clicks: Number(row.clicks ?? 0),
      impressions: Number(row.impressions ?? 0),
      ctr: Number(row.ctr ?? 0),
      position: Number(row.position ?? 0),
    }))

    return {
      status: "connected",
      data: {
        clicks: Number(totals?.clicks ?? 0),
        impressions: Number(totals?.impressions ?? 0),
        ctr: Number(totals?.ctr ?? 0),
        position: Number(totals?.position ?? 0),
        pages,
      },
    }
  } catch (error) {
    return {
      status: "error",
      message: error instanceof Error ? error.message : "Failed to load Search Console report.",
    }
  }
}

export async function getAnalyticsReport(rawRange?: string): Promise<AnalyticsReport> {
  const dateRange = resolveDateRange(rawRange)
  const [ga4, gsc] = await Promise.all([
    fetchGa4Summary(dateRange),
    fetchGscSummary(dateRange),
  ])
  return {
    dateRange,
    gaTagConfigured: Boolean(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim()),
    ga4,
    gsc,
  }
}
