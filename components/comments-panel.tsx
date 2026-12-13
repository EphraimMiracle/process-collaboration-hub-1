"use client"
import { useState } from "react"
import { run } from "@/lib/data"
import type { Comment, Doc, Review } from "@/lib/types"
import { cn, fmtDateTime } from "@/lib/utils"
import { useApp } from "./app-shell"
import type { Selection } from "./pdf-viewer"
import { Button, Card, Empty, ErrorNote, Textarea } from "./ui"

export function CommentsPanel({ doc, review, comments, selection, clearSelection, activeId, onPick }: {
  doc: Doc; review?: Review; comments: Comment[]; selection: Selection | null; clearSelection: () => void
  activeId: string | null; onPick: (c: Comment) => void
}) {
  const { me, nameOf, reload } = useApp()
  const [body, setBody] = useState("")
  const [replyTo, setReplyTo] = useState<string | null>(null)
  const [reply, setReply] = useState("")
  const [showResolved, setShowResolved] = useState(false)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const canComment = review && (review.status === "open" || review.status === "awaiting_approval")

  async function act(fn: () => Promise<unknown>) {
    setBusy(true); setError("")
    try { await fn(); await reload() } catch (e) { setError(e instanceof Error ? e.message : "Something went wrong") }
    finally { setBusy(false) }
  }
  const post = (text: string, parent: string | null, s: Selection | null) =>
    run("add_comment", { p_review: review!.id, p_body: text, p_parent: parent, p_page: s?.page ?? null, p_quote: s?.quote ?? null, p_rects: s?.rects ?? null })

  const roots = comments.filter((c) => !c.parent_id)
  const shown = roots.filter((c) => showResolved || !c.resolved_at)
  const unresolved = roots.filter((c) => !c.resolved_at).length

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">Comments <span className="text-sm font-normal text-muted">{unresolved} unresolved</span></h2>
        <label className="flex items-center gap-1.5 text-[13px]"><input type="checkbox" checked={showResolved} onChange={(e) => setShowResolved(e.target.checked)} /> Show resolved</label>
      </div>
      {canComment && (
        <form className="flex flex-col gap-2" onSubmit={(e) => { e.preventDefault(); act(async () => { await post(body, null, selection); setBody(""); clearSelection() }) }}>
          {selection ? (
            <p className="rounded-lg bg-warning-soft px-3 py-2 text-[13px]">On page {selection.page}: “{selection.quote}” <button type="button" className="ml-1 font-semibold underline" onClick={clearSelection}>Remove</button></p>
          ) : <p className="text-[13px] text-muted">Select text in the document to attach your comment to it.</p>}
          <Textarea aria-label="New comment" placeholder="Write a comment" value={body} onChange={(e) => setBody(e.target.value)} required />
          <Button type="submit" size="sm" disabled={busy || !body.trim()} className="self-start">Add comment</Button>
        </form>
      )}
      <ErrorNote>{error}</ErrorNote>
      {shown.length === 0 && <Empty>No comments to show.</Empty>}
      {shown.map((c) => (
        <article key={c.id} className={cn("flex flex-col gap-2 rounded-xl border border-border p-3", activeId === c.id && "border-primary bg-primary-soft/40")}>
          {c.quote && <button className="border-b border-border pb-2 text-left text-[13px] text-muted hover:underline" onClick={() => onPick(c)}>Page {c.page}: “{c.quote}”</button>}
          {[c, ...comments.filter((r) => r.parent_id === c.id)].map((m) => (
            <div key={m.id} className={cn(m.parent_id && "ml-4")}>
              <p className="text-[13px] text-muted"><strong className="text-foreground">{nameOf(m.author_id)}</strong> · {fmtDateTime(m.created_at)}</p>
              <p className="whitespace-pre-wrap">{m.body}</p>
            </div>
          ))}
          {c.resolved_at && <p className="text-[13px] font-semibold text-success">Resolved {fmtDateTime(c.resolved_at)}</p>}
          <div className="flex gap-2">
            {canComment && <Button size="sm" variant="ghost" onClick={() => { setReplyTo(replyTo === c.id ? null : c.id); setReply("") }}>Reply</Button>}
            {!c.resolved_at && (me.id === c.author_id || me.id === doc.owner_id) && <Button size="sm" variant="ghost" disabled={busy} onClick={() => act(() => run("resolve_comment", { p_comment: c.id }))}>Resolve</Button>}
          </div>
          {replyTo === c.id && (
            <form className="flex flex-col gap-2" onSubmit={(e) => { e.preventDefault(); act(async () => { await post(reply, c.id, null); setReplyTo(null) }) }}>
              <Textarea aria-label="Reply" value={reply} onChange={(e) => setReply(e.target.value)} required autoFocus />
              <Button type="submit" size="sm" disabled={busy || !reply.trim()} className="self-start">Send reply</Button>
            </form>
          )}
        </article>
      ))}
    </Card>
  )
}
