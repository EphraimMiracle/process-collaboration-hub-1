"use client"
import { useState } from "react"
import { run } from "@/lib/data"
import type { Doc, Review } from "@/lib/types"
import { fmtDate, fmtDateTime, isOverdue } from "@/lib/utils"
import { useApp } from "./app-shell"
import { StatusBadge } from "./status-badge"
import { Button, Card, ErrorNote, Textarea } from "./ui"

const outcomes: Record<string, string> = { acceptable: "Acceptable", changes_required: "Changes required" }

export function ReviewPanel({ doc, review }: { doc: Doc; review: Review }) {
  const { me, data, tasks, nameOf, reload } = useApp()
  const [note, setNote] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const people = data.assignments.filter((a) => a.review_id === review.id).sort((a, b) => a.kind === b.kind ? a.position - b.position : a.kind === "reviewer" ? -1 : 1)
  const mine = tasks.filter((t) => t.review.id === review.id && t.actionable)

  async function act(fn: string, args: Record<string, unknown>) {
    setBusy(true); setError("")
    try { await run(fn, args); setNote(""); await reload() } catch (e) { setError(e instanceof Error ? e.message : "Something went wrong") }
    finally { setBusy(false) }
  }

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold">Review progress</h2>
        <StatusBadge status={review.status} />
      </div>
      <p className="text-muted">Version {review.version} · Due {fmtDate(review.due_date)}{isOverdue(review.due_date) && (review.status === "open" || review.status === "awaiting_approval") && <strong className="text-danger"> · Overdue</strong>} · {review.sequence === "sequential" ? "One after another" : "All at once"}</p>
      {review.instructions && <p className="whitespace-pre-wrap rounded-lg bg-subtle p-3">{review.instructions}</p>}
      <ul className="flex flex-col divide-y divide-border">
        {people.map((a) => (
          <li key={a.id} className="py-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span><strong>{nameOf(a.user_id)}</strong> <span className="text-[13px] text-muted">Reviewer</span></span>
              <StatusBadge status={a.outcome === "changes_required" ? "changes_requested" : a.status} />
            </div>
            {a.outcome && <p className="text-[13px] text-muted">{outcomes[a.outcome]}{a.decided_at && `, ${fmtDateTime(a.decided_at)}`}{a.note && `: ${a.note}`}</p>}
          </li>
        ))}
      </ul>
      {mine.map(({ assignment: a }) => (
        <div key={a.id} className="flex flex-col gap-2 rounded-xl border border-primary p-3">
          <h3 className="font-bold">Submit your review</h3>
          <Textarea aria-label="Summary" placeholder="Summary (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
          <div className="flex flex-wrap gap-2">
            <Button disabled={busy} onClick={() => act("submit_review", { p_review: review.id, p_outcome: "acceptable", p_note: note })}>Acceptable</Button>
            <Button variant="outline" disabled={busy} onClick={() => act("submit_review", { p_review: review.id, p_outcome: "changes_required", p_note: note })}>Changes required</Button>
          </div>
        </div>
      ))}
      {review.status === "completed" && doc.owner_id === me.id && <Button disabled={busy} onClick={() => act("close_review", { p_review: review.id })}>Close review</Button>}
      <ErrorNote>{error}</ErrorNote>
    </Card>
  )
}
