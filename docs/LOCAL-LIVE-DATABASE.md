# Connect your Windows development site to VPS PostgreSQL

Run these commands in Windows PowerShell inside this project, not inside the VPS SSH session.

1. Run `npm run db:setup-local`. Enter the PostgreSQL password you chose for `alfagulf_blog`. It writes the ignored `.env.local` file and URL-encodes the password. Existing unrelated settings are preserved.
2. In another Windows terminal in this project, run `npm run db:tunnel`. Enter your VPS SSH password when prompted. The command intentionally stays running without a shell prompt. Keep this terminal open. If SSH asks about a new host key, verify the fingerprint through your VPS provider before accepting it.
3. In the first terminal, run `npm run db:check`. It checks connectivity and required tables without changing data.
4. Stop and restart your local development server with `npm run dev`. Open the localhost URL printed by Next.js and visit `/admin` or `/news`.

The local endpoint `127.0.0.1:5433` forwards over SSH to the VPS's `127.0.0.1:5432`. Do not open database port 5432 to the internet. The npm tunnel command uses the root SSH account already used during this setup; you can replace it with `deploy` once SSH access is configured for that account.

This is the **live database**. Publishing, editing, unpublishing, admin password resets, and migrations from your local project affect the live site. Use a separate development database if you want to experiment with content safely. Your existing live admin credentials also work in the local dashboard.

The local connection string must not be copied to the VPS: its port 5433 is only for your Windows tunnel. Keep the VPS connection using port 5432. Close the tunnel with Ctrl+C when finished. Without it, database-backed pages will be unavailable locally. Neither script prints or commits the database password.
