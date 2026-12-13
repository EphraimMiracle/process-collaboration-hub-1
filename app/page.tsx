"use client"
import { ArrowRight, Check, Clock, Eye, FileText, Upload } from "lucide-react"
import Link from "next/link"
import { useApp } from "@/components/app-shell"
import { StatusBadge } from "@/components/status-badge"
import { Card, Empty, Table, buttonClass } from "@/components/ui"
import { cn, fmtDate, isOverdue } from "@/lib/utils"

export default function Dashboard() {
  const { me, data, tasks, nameOf } = useApp()
  const count = (...s: string[]) => data.docs.filter((d) => s.includes(d.status)).length
  const total = data.docs.length
  const completed = count("reviewed")
  const queue = tasks.filter((t) => t.actionable)
  const overdue = data.assignments.filter((a) => {
    const r = data.reviews.find((x) => x.id === a.review_id)
    return r && a.status !== "submitted" && isOverdue(r.due_date) && (r.status === "open")
  }).length
  const hour = new Date().getHours()
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening"

  const stats = [
    { label: "Total documents", value: total, note: "Across all statuses", Icon: FileText, tone: "bg-primary text-white" },
    { label: "Awaiting review", value: count("awaiting_review"), note: "Not started", Icon: Clock, tone: "bg-accent text-foreground" },
    { label: "In review", value: count("in_review"), note: "With reviewers", Icon: Eye, tone: "bg-primary-soft text-primary" },
    { label: "Completed", value: completed, note: "All reviews submitted", Icon: Check, tone: "bg-success text-white" },
  ]
  const segments = [
    { label: "Draft", value: count("draft"), color: "#94a3b8" },
    { label: "Awaiting review", value: count("awaiting_review"), color: "#CDB41A" },
    { label: "In review", value: count("in_review"), color: "#015072" },
    { label: "Completed", value: completed, color: "#366A5B" },
  ]
  let start = 0
  const gradient = segments.map((s) => { const from = start; start += total ? (s.value / total) * 100 : 0; return `${s.color} ${from}% ${start}%` }).join(", ")

  return (
    <>
      <section data-dark className="relative flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-2xl bg-primary px-7 py-[26px] text-white">
        <svg width="360" height="180" viewBox="0 0 360 180" aria-hidden className="absolute right-0 top-0"><path d="M150 0H360V180H60Z" fill="#366A5B" /><path d="M290 0H360V180H200Z" fill="#CDB41A" /></svg>
        <div className="relative">
          <h1 className="text-[30px] font-bold leading-9 tracking-[-0.02em]">{greeting}, {me.full_name.split(" ")[0]}</h1>
          <p className="mt-1.5 text-base leading-6 text-primary-soft">
            {queue.length === 0 ? "Nothing is waiting for you right now." : `${queue.length} document${queue.length > 1 ? "s are" : " is"} waiting for you.`}
            {overdue > 0 && ` ${overdue} assignment${overdue > 1 ? "s are" : " is"} overdue.`}
          </p>
        </div>
        {me.role === "analyst" && (
          <Link href="/documents?upload=1" className={cn(buttonClass({ variant: "accent" }), "relative")}><Upload size={18} aria-hidden /> Upload document</Link>
        )}
      </section>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(210px,1fr))] gap-4">
        {stats.map((s) => (
          <Link key={s.label} href="/documents" className="flex items-center gap-3.5 rounded-2xl border border-border bg-white p-[18px] shadow-card">
            <span className={cn("flex size-12 flex-none items-center justify-center rounded-xl", s.tone)}><s.Icon size={22} aria-hidden /></span>
            <span className="flex flex-col">
              <span className="text-[28px] font-bold leading-8">{s.value}</span>
              <span className="font-semibold">{s.label}</span>
              <span className="text-[13px] text-muted">{s.note}</span>
            </span>
          </Link>
        ))}
      </div>

      <div className="flex flex-wrap items-stretch gap-5">
        <Card className="min-w-0 flex-[999_1_600px]">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-bold">Recent documents</h2>
            <Link href="/documents" className="font-semibold text-primary hover:underline">View all {total} →</Link>
          </div>
          {total === 0 ? <Empty>No documents yet.</Empty> : (
            <Table head={["Document", "Owner", "Status", "Last updated"]}>
              {data.docs.slice(0, 5).map((d) => (
                <tr key={d.id}>
                  <td className="font-semibold"><Link href={`/documents/${d.id}`} className="hover:underline">{d.title}</Link></td>
                  <td className="text-muted">{nameOf(d.owner_id)}</td>
                  <td><StatusBadge status={d.status} /></td>
                  <td className="whitespace-nowrap text-muted">{fmtDate(d.updated_at)}</td>
                </tr>
              ))}
            </Table>
          )}
        </Card>
        <Card className="flex flex-[1_1_300px] flex-col gap-3">
          <h2 className="text-lg font-bold">Your review queue</h2>
          {queue.length === 0 && <Empty>You are all caught up.</Empty>}
          {queue.slice(0, 3).map((t, i) => (
            <article key={t.assignment.id} className="flex flex-col gap-2.5 rounded-xl border border-border p-3.5">
              <h3 className="text-[15px] font-semibold">{t.doc.title}</h3>
              <div className="flex items-center justify-between gap-2">
                <span className={cn("text-[13px] text-muted", t.state === "overdue" && "font-semibold text-danger")}>
                  {t.state === "overdue" ? "Overdue: " : "Due "}{fmtDate(t.review.due_date)}
                </span>
                <Link href={`/documents/${t.doc.id}`} className={buttonClass({ variant: i === 0 ? "default" : "outline" })}>
                  Review <ArrowRight size={16} aria-hidden />
                </Link>
              </div>
            </article>
          ))}
        </Card>
      </div>

      <Card className="flex flex-wrap items-center gap-8 px-6">
        <div role="img" aria-label={segments.map((s) => `${s.value} ${s.label}`).join(", ")} className="relative size-[120px] rounded-full" style={{ background: total ? `conic-gradient(${gradient})` : "#e2e8f0" }}>
          <span className="absolute inset-[18px] flex items-center justify-center rounded-full bg-white text-3xl font-bold">{total}</span>
        </div>
        <div className="grid flex-[1_1_300px] gap-x-10 gap-y-2 sm:grid-cols-2">
          <h2 className="col-span-full text-base font-bold">Status breakdown</h2>
          {segments.map((s) => (
            <div key={s.label} className="flex items-center gap-2.5">
              <span className="size-3 rounded-[3px]" style={{ background: s.color }} /><span className="text-muted">{s.label}</span><span className="ml-auto font-bold">{s.value}</span>
            </div>
          ))}
        </div>
      </Card>
    </>
  )
}
