"use client"
import { Bell, ClipboardCheck, FileText, History, Home, LogOut, Search, Send, Settings } from "lucide-react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { createContext, useContext, useEffect, useState } from "react"
import { useLoader, type Data } from "@/lib/data"
import { isConfigured, supabase } from "@/lib/supabase"
import type { Profile } from "@/lib/types"
import { cn } from "@/lib/utils"
import { myTasks, type Task } from "@/lib/workflow"
import { ErrorNote } from "./ui"

type App = { me: Profile; data: Data; tasks: Task[]; reload: () => Promise<void>; nameOf: (id: string) => string }
const Ctx = createContext<App | null>(null)
export const useApp = () => useContext(Ctx)!

export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname()
  const router = useRouter()
  const [userId, setUserId] = useState<string | null | undefined>(undefined)

  useEffect(() => {
    if (!isConfigured) return
    supabase.auth.getSession().then(({ data }) => setUserId(data.session?.user.id ?? null))
    const { data } = supabase.auth.onAuthStateChange((_e, session) => setUserId(session?.user.id ?? null))
    return () => data.subscription.unsubscribe()
  }, [])
  useEffect(() => {
    if (userId === null && path !== "/login") router.replace("/login")
  }, [userId, path, router])

  if (!isConfigured)
    return (
      <main className="mx-auto max-w-lg p-8">
        <h1 className="text-xl font-bold">Almost there: connect Supabase</h1>
        <p className="mt-2 text-muted">Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY (see README.md), then restart or redeploy.</p>
      </main>
    )
  if (path === "/login") return <>{children}</>
  if (!userId) return <p className="p-8 text-muted">Loading…</p>
  return <Workspace key={userId} userId={userId}>{children}</Workspace>
}

function Workspace({ userId, children }: { userId: string; children: React.ReactNode }) {
  const path = usePathname()
  const router = useRouter()
  const { data, loading, error, reload } = useLoader()
  const [query, setQuery] = useState("")
  const me = data.profiles.find((p) => p.id === userId)

  if (loading) return <p className="p-8 text-muted">Loading…</p>
  if (!me)
    return (
      <div className="flex max-w-md flex-col items-start gap-3 p-8">
        <ErrorNote>{error || "Your account has no profile. Run schema.sql before creating users."}</ErrorNote>
        <button className="font-semibold text-primary underline" onClick={() => supabase.auth.signOut()}>Sign out</button>
      </div>
    )

  const tasks = myTasks(me.id, data.docs, data.reviews, data.assignments)
  const open = tasks.filter((t) => t.actionable).length
  const unread = data.notifications.filter((n) => !n.read_at).length
  const nameOf = (id: string) => data.profiles.find((p) => p.id === id)?.full_name ?? "Unknown"
  const nav = [
    { href: "/", label: "Dashboard", Icon: Home },
    { href: "/documents", label: "Process Documents", Icon: FileText },
    { href: "/my-reviews", label: "My Reviews", Icon: ClipboardCheck, count: open },
    { href: "/requests", label: "Review Requests", Icon: Send },
    { href: "/notifications", label: "Notifications", Icon: Bell, count: unread },
    { href: "/activity", label: "Activity History", Icon: History },
    { href: "/settings", label: "Settings", Icon: Settings },
  ]

  return (
    <Ctx.Provider value={{ me, data, tasks, reload, nameOf }}>
      <div className="flex min-h-screen flex-col md:flex-row">
        <aside data-dark className="flex flex-col gap-7 bg-primary px-4 py-6 md:w-[248px] md:flex-none">
          <div className="flex items-center gap-3 px-1.5 text-[15px] font-bold leading-[19px] text-white">
            <svg width="34" height="40" viewBox="0 0 34 40" aria-hidden><path d="M2 2 32 20 17 29V13L2 4Z" fill="#FFCC04" /><path d="M2 38 32 20 17 29 2 20Z" fill="#7FB5A6" /></svg>
            <span>Process<br />Collaboration Hub</span>
          </div>
          <nav aria-label="Main" className="flex flex-col gap-1.5">
            {nav.map(({ href, label, Icon, count }) => {
              const active = href === "/" ? path === "/" : path.startsWith(href)
              return (
                <Link key={href} href={href} aria-current={active ? "page" : undefined}
                  className={cn("flex h-11 items-center gap-3 rounded-[10px] px-3.5 font-medium text-primary-soft hover:bg-primary-hover",
                    active && "bg-accent font-semibold text-foreground hover:bg-accent")}>
                  <Icon size={18} aria-hidden /> {label}
                  {count ? <span className={cn("ml-auto flex size-[22px] items-center justify-center rounded-full text-xs font-bold text-foreground", active ? "bg-white" : "bg-accent")}>{count}</span> : null}
                </Link>
              )
            })}
          </nav>
          <div className="mt-auto flex items-center gap-3 border-t border-[#5b8fa8] pt-4">
            <span className="flex size-10 flex-none items-center justify-center rounded-full bg-warning-soft font-bold uppercase text-primary">{me.full_name.slice(0, 2)}</span>
            <span className="min-w-0 flex-1 font-semibold text-white">
              <span className="block truncate">{me.full_name}</span>
              <span className="text-[13px] font-normal text-primary-soft">{me.role === "analyst" ? "Analyst" : "Reviewer"}</span>
            </span>
            <button aria-label="Sign out" className="flex size-9 items-center justify-center rounded-lg text-white hover:bg-primary-hover" onClick={() => supabase.auth.signOut()}><LogOut size={18} aria-hidden /></button>
          </div>
        </aside>
        <main className="flex min-w-0 flex-1 flex-col gap-5 px-5 py-6 md:px-8">
          <header className="flex items-center justify-between gap-3">
            <form role="search" className="flex h-11 w-full max-w-[460px] items-center gap-2.5 rounded-[10px] border border-input bg-white px-3.5 text-muted"
              onSubmit={(e) => { e.preventDefault(); router.push(`/documents?q=${encodeURIComponent(query)}`) }}>
              <Search size={18} aria-hidden />
              <input type="search" aria-label="Search documents" placeholder="Search documents, processes…" value={query} onChange={(e) => setQuery(e.target.value)} className="min-w-0 flex-1 text-foreground" />
            </form>
            <Link href="/notifications" aria-label={`Notifications, ${unread} unread`} className="relative flex size-11 flex-none items-center justify-center rounded-[10px] border border-border bg-white text-primary">
              <Bell size={20} aria-hidden />
              {unread > 0 && <span className="absolute -right-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full bg-accent text-xs font-bold text-foreground">{unread}</span>}
            </Link>
          </header>
          <ErrorNote>{error}</ErrorNote>
          {children}
        </main>
      </div>
    </Ctx.Provider>
  )
}
