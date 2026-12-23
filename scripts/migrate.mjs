import { readFile } from "node:fs/promises"
import nextEnv from "@next/env"
import pg from "pg"

nextEnv.loadEnvConfig(process.cwd())
if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is missing.")
  process.exit(1)
}

const files = [
  "../db/migrations/001-blog.sql",
  "../db/migrations/002-admin.sql",
  "../db/migrations/003-editor.sql",
  "../db/migrations/004-brief.sql",
]

const client = new pg.Client({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 5000 })
try {
  await client.connect()
  for (const file of files) {
    await client.query(await readFile(new URL(file, import.meta.url), "utf8"))
    console.log("Applied:", file.split("/").pop())
  }
  console.log("All migrations complete.")
} finally {
  await client.end()
}
