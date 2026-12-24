import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import ts from "typescript"

const moduleUrl = source => `data:text/javascript;base64,${Buffer.from(ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext },
}).outputText).toString("base64")}`
const contentUrl = moduleUrl(await readFile(new URL("../lib/blog-content.ts", import.meta.url), "utf8"))
const source = await readFile(new URL("../lib/blog-seo.ts", import.meta.url), "utf8")
const { evaluateBlogSeo } = await import(moduleUrl(source.replace("@/lib/blog-content", contentUrl)))
const base = { title: "", slug: "", excerpt: "", content: "", primaryKeyword: "IT infrastructure installation Saudi Arabia" }
const check = (input, id) => evaluateBlogSeo({ ...base, ...input }).checks.find(item => item.id === id)
const phrase = "IT infrastructure installation in Saudi Arabia"

for (const title of [phrase, "IT-infrastructure installation Saudi Arabia", "IT infrastructure\u00a0 installation SAUDI ARABIA"]) {
  assert.equal(check({ title }, "keyword-title").passed, true, title)
}
assert.equal(check({ seoTitle: phrase }, "keyword-title").passed, true)
assert.equal(check({ excerpt: phrase }, "keyword-intro").passed, true)
assert.equal(check({ content: `\r\n# Overview\r\n\r\n## Introduction\r\n\r\n**${phrase}** helps businesses.` }, "keyword-intro").passed, true)
assert.equal(check({ content: `Unrelated introduction.\n\n${phrase}` }, "keyword-intro").passed, false)
assert.equal(check({ content: `${phrase}.\n\n${phrase}.` }, "keyword-body").points, 6)
assert.equal(check({ content: phrase }, "keyword-body").points, 3)
assert.equal(check({ slug: "it-infrastructure-installation-in-saudi-arabia" }, "keyword-slug").passed, true)
assert.equal(check({ title: "IT infrastructure installation", seoTitle: "Saudi Arabia" }, "keyword-title").passed, false)
assert.equal(check({ title: "IT infrastructure installation Saudi Arabian" }, "keyword-title").passed, false)
assert.equal(check({ title: "IT infrastructure installation with unrelated services in Saudi Arabia" }, "keyword-title").passed, false)
assert.equal(check({ primaryKeyword: "IT", title: "Security solutions" }, "keyword-title").passed, false)
assert.equal(check({ primaryKeyword: "   " }, "keyword-missing").passed, false)
console.log("SEO keyword regression checks passed")
