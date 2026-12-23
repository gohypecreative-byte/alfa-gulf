# Alfa Gulf blog on your VPS

The journal is at `/news`; `/blog` redirects there. It uses your VPS PostgreSQL database, with no hosted database subscription. Articles, topic filters, individual pages and the sitemap read published content on each request. Saving a post does not require rebuilding. Manage posts and SEO at `/admin`, or use the SSH commands below. Development without DATABASE_URL previews the existing sample articles; production and the dashboard require PostgreSQL.

## Dashboard login and SEO editing

After uploading the latest files, from `/home/deploy/alfa-gulf` as the deploy user:

```bash
npm ci && npm run blog -- migrate && npm run blog -- admin admin
```

The last command creates login ID `admin` and prints a randomly generated password once in your terminal. Save it in a password manager; do not paste it into chat. Run the same command again to reset the password and invalidate that user's sessions. There is no default password.

Then run `npm run build` and restart your existing application service. Visit `https://alfa-gulf.com/admin` and sign in. Use the actual live HTTPS hostname if different. Production login requires HTTPS. The database connection must be configured first; uploading files alone does not create the account.

The dashboard supports Markdown writing with H1/H2/H3, bold, italic, strikethrough, bullet and numbered lists, quotes, dividers, links, code and tables. Use split/write/preview modes, Ctrl+B/Ctrl+I shortcuts, or the full reading preview. It includes category suggestions, up to 15 tags, word/character counts, calculated reading time, draft/publish status, publication scheduling in UTC, SEO titles/descriptions and a search preview. Existing section-based articles open automatically as Markdown without changing their saved content until you save. Existing article slugs stay fixed. Raw HTML is not executed. SEO fields populate metadata, canonical URLs, Open Graph and Twitter previews; search engines may choose different snippets.

Upload JPG, PNG or WebP covers up to 5 MB by browsing or dragging a file into the cover picker. Images are validated, resized and converted to WebP, then stored in PostgreSQL and served through `/media/blog/`. Uploads from a local dashboard are available on the live site once this code is deployed because both use the same database. Uploaded cover URLs are public, including covers for drafts. Add image descriptions for accessibility. Existing website image paths and images.unsplash.com URLs also work. Replacing a cover retains the old image in the database; database backups include uploaded images.

For the editor upgrade, deploy all updated files, run `npm ci`, `npm run blog -- migrate`, `npm run build`, and restart the existing app service. Migration `003-editor.sql` adds content, tags and image storage without overwriting existing articles. For an Nginx proxy, allow `client_max_body_size 6m` on the site's server block if uploads return HTTP 413; keep the application's own 5 MB limit.

Sessions expire after eight hours. Five sign-in attempts per account are allowed in a 15-minute window; wait before retrying if the limit is reached. Sign out revokes the current session. Dashboard pages are marked noindex, and reads and writes require authentication. Keep the reverse proxy Host/X-Forwarded-Host set to the public hostname for Next.js Server Action origin checks.

## 1. Prepare PostgreSQL

In your existing VPS SSH terminal:

```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo systemctl enable --now postgresql
sudo -u postgres createuser --pwprompt alfagulf_blog
sudo -u postgres createdb --owner=alfagulf_blog alfagulf
```

Enter a strong, unique database password at the prompt. These are new names for this website: do not reuse or modify Xelectron's database. If the role/database already exists, inspect it rather than rerunning creation. Keep PostgreSQL listening on localhost; do not open port 5432 to the internet. Ubuntu's defaults support local TCP password authentication. See the [Ubuntu PostgreSQL guide](https://ubuntu.com/server/docs/install-and-configure-postgresql/).

## 2. Deploy the updated project

Upload or pull this project into your existing website directory. Use your normal non-root application account for the commands below. Use Node.js 24 LTS (the article CLI needs TypeScript stripping). Replace `/path/to/alfagulf` with the actual application directory; this repository cannot determine it from the screenshot.

```bash
cd /path/to/alfagulf
npm ci
cp -n .env.example .env.local
nano .env.local
chmod 600 .env.local
```

Set `DATABASE_URL` to:

```dotenv
DATABASE_URL=postgresql://alfagulf_blog:YOUR_URL_ENCODED_PASSWORD@127.0.0.1:5432/alfagulf
```

URL-encode special characters in the password (for example `@` becomes `%40`). Never add this file to Git. If the app runs on a different server or in Docker, localhost points to that environment; use a private database connection appropriate to that deployment instead.

```bash
npm run blog -- migrate
npm run blog -- seed
npm run blog -- list
npm run build
```

Migration creates the blog table without deleting existing posts. Seeding adds the four existing sample stories as **drafts**, and never overwrites existing articles. Review content before publishing.

## 3. Add or publish a story

```bash
cp docs/article.example.json article.json
nano article.json
npm run blog -- save article.json
npm run blog -- list
```

Edit the title, slug, excerpt, category, image, alt text and sections. Set `published` to `true` to publish or `false` to unpublish. Saving an existing slug updates that article. A new slug creates a new article; changing a slug does not delete the old one. Optional `publishedAt` accepts an ISO date such as `2027-01-15T09:00:00Z`; future dates keep stories hidden until that time. Omit it to preserve an existing publication date or use the current time for a new story.

For CLI imports, use `content` containing Markdown or the original `sections` array, plus optional `tags` as an array of strings. Images can use an uploaded `/media/blog/...webp` path, an existing local `/public` path (without the `/public` prefix), or an HTTPS images.unsplash.com URL. Put new static image files in `public` before building/deploying. Keep edited JSON files outside Git if they contain unpublished material.

## 4. Start the live site

If the site already uses PM2, systemd, Docker, or a hosting panel, restart that existing service after the successful build. Ensure its working directory is the project folder and DATABASE_URL is available. Keep your existing domain and HTTPS reverse proxy configuration.

For a new service, create `/etc/systemd/system/alfagulf.service` with the following, replacing `APP_USER`, `/path/to/alfagulf`, and `/usr/bin/npm` (check `command -v npm`) with real values:

```ini
[Unit]
Description=Alfa Gulf website
After=network.target postgresql.service

[Service]
Type=simple
User=APP_USER
WorkingDirectory=/path/to/alfagulf
Environment=NODE_ENV=production
EnvironmentFile=/path/to/alfagulf/.env.local
ExecStart=/usr/bin/npm run start -- --hostname 127.0.0.1 --port 3000
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now alfagulf
sudo systemctl status alfagulf
```

Use an unused port if 3000 is already occupied, and configure your existing HTTPS reverse proxy to that port. Do not replace another site's proxy settings. If this is a fresh server without a domain/proxy, those details are needed before exposing the site publicly.

Verify `/news`, a published `/news/your-slug`, `/blog`, and `/sitemap.xml` on the live domain. A draft or unknown slug must return 404. Search and topic filters should narrow the list. If the journal is unavailable, check `journalctl -u alfagulf -n 50` and confirm the database connection and migration. Database failures are not replaced by sample content in production.

## Backups

Before updates and on a regular schedule, take a PostgreSQL backup and copy it to secure off-server storage:

```bash
sudo -u postgres pg_dump -Fc alfagulf > alfagulf-backup.dump
```

Back up image assets separately. Test restoration into a separate database before relying on backups. Never restore over a live database without a recovery plan.

Implementation uses parameterized SQL and a small connection pool, following [node-postgres documentation](https://node-postgres.com/features/queries).
