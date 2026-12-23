import nextEnv from "@next/env"
import pg from "pg"

nextEnv.loadEnvConfig(process.cwd())
if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is missing. Run npm run db:setup-local first.")
  process.exit(1)
}
const client = new pg.Client({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 5000, statement_timeout: 5000 })
try {
  await client.connect()
  const { rows } = await client.query("SELECT current_database() AS database, current_user AS username, to_regclass('public.blog_posts') IS NOT NULL AS blog_ready, to_regclass('public.blog_admin') IS NOT NULL AS admin_ready, to_regclass('public.blog_images') IS NOT NULL AND EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='blog_posts' AND column_name='tags') AS editor_ready, to_regclass('public.blog_revisions') IS NOT NULL AND to_regclass('public.blog_redirects') IS NOT NULL AND EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='blog_posts' AND column_name='primary_keyword') AS brief_ready")
  console.table(rows)
  console.log("Database connection succeeded. This check did not change any data.")
  if (!rows[0].blog_ready || !rows[0].admin_ready || !rows[0].editor_ready || !rows[0].brief_ready) {
    console.log("Some blog tables are missing. Apply the blog migrations during your VPS setup.")
    process.exitCode = 1
  }
} catch (error) {
  const messages = {
    ECONNREFUSED: "Connection refused. Start npm run db:tunnel and keep that terminal open.",
    "28P01": "Database password was rejected. Run npm run db:setup-local again with the PostgreSQL password.",
    "3D000": "Database alfagulf was not found. Check the VPS database setup.",
  }
  console.error(messages[error.code] || "Database connection failed. Check the SSH tunnel, PostgreSQL service, and local connection settings.")
  process.exitCode = 1
} finally {
  await client.end()
}
