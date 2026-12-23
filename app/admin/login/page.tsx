import { login } from "../actions"

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams
  return <div className="flex min-h-screen items-center justify-center px-4 py-12"><div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8"><p className="text-sm font-medium text-brand">Alfa Gulf</p><h1 className="mt-3 text-3xl font-medium">Blog dashboard</h1><p className="mt-3 text-slate-600">Sign in to manage articles and search previews.</p>
    {error && <p role="alert" className="mt-5 rounded-md bg-red-50 p-3 text-sm text-red-800">{error === "unavailable" ? "Sign-in is unavailable. Check the database setup and try again." : "Unable to sign in. Check your login ID and password. After five attempts, wait 15 minutes."}</p>}
    <form action={login} className="mt-7 space-y-5"><label className="block text-sm font-medium">Login ID<input name="username" required maxLength={80} autoComplete="username" className="mt-2 w-full rounded-md border border-slate-300 p-3" /></label><label className="block text-sm font-medium">Password<input name="password" type="password" required maxLength={256} autoComplete="current-password" className="mt-2 w-full rounded-md border border-slate-300 p-3" /></label><button className="w-full rounded-md bg-brand px-5 py-3 font-medium text-white">Sign in</button></form>
  </div></div>
}
