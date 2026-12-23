export type ArticleContent = { content?: string; sections: { title: string; text: string }[] }
export function articleContent(post: ArticleContent) {
  return post.content?.trim() ? post.content : post.sections.map(section => `## ${section.title}\n\n${section.text}`).join("\n\n")
}
export function wordCount(content: string) { return content.trim() ? content.trim().split(/\s+/).length : 0 }
export function readMinutes(content: string) { return Math.max(1, Math.ceil(wordCount(content) / 200)) }
export function safeLink(value: string) {
  return /^(https?:\/\/|mailto:|tel:|\/(?!\/)|#)/i.test(value) && !/[\u0000-\u0020\\]/.test(value)
}
export function validCover(value: string) {
  return /^\/(?!\/)[a-zA-Z0-9/_ .-]+\.(webp|png|jpe?g)$/.test(value) || /^https:\/\/images\.unsplash\.com\//.test(value)
}
