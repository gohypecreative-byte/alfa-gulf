const SITE_URL = "https://alfa-gulf.com"

export type SocialImage = {
  url: string
  width: number
  height: number
  alt: string
  type: string
}

// Existing landscape fallback until a custom 1200x630 blog banner is supplied.
// Replace this URL/dimensions (or set NEXT_PUBLIC_NEWS_OG_IMAGE) with your approved 1200x630 banner.
export const DEFAULT_NEWS_OG_IMAGE: SocialImage = process.env.NEXT_PUBLIC_NEWS_OG_IMAGE?.trim()
  ? {
      url: new URL(process.env.NEXT_PUBLIC_NEWS_OG_IMAGE.trim(), SITE_URL).href,
      width: 1200,
      height: 630,
      alt: "Alfa Gulf Journal — Construction and IT insights for Saudi Arabia",
      type: "image/jpeg",
    }
  : {
      url: `${SITE_URL}/service-img/mep-01.jpg`,
      width: 1280,
      height: 960,
      alt: "Alfa Gulf Journal — Construction and IT insights for Saudi Arabia",
      type: "image/jpeg",
    }

// Add custom 1200x630 category override images here when available.
// Unlisted categories automatically fall back to DEFAULT_NEWS_OG_IMAGE.
const CATEGORY_OG_IMAGES: Record<string, SocialImage> = {}

export function getNewsSocialImage(category?: string): SocialImage {
  if (!category) return DEFAULT_NEWS_OG_IMAGE
  return CATEGORY_OG_IMAGES[category] ?? DEFAULT_NEWS_OG_IMAGE
}
