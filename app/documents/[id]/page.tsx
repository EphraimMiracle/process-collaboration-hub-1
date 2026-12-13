"use client"
import { useParams } from "next/navigation"
import { useEffect, useState } from "react"
import { useApp } from "@/components/app-shell"
import { CommentsPanel } from "@/components/comments-panel"
import { PdfViewer, type Selection } from "@/components/pdf-viewer"
import { ReviewForm } from "@/components/review-form"
import { ReviewPanel } from "@/components/review-panel"
import { StatusBadge } from "@/components/status-badge"
import { Button, Card, Empty, ErrorNote, PageTitle, Select } from "@/components/ui"
import { run, uploadPdf } from "@/lib/data"
import { fmtDateTime } from "@/lib/utils"

export default function DocumentPage() {
  const { id } = useParams<{ id: string }>()
  const { me, data, tasks, nameOf, reload } = useApp()
  const [version, setVersion] = useState<number | null>(null)
  const [page, setPage] = useState(1)
  const [selection, setSelection] = useState<Selection | null>(null)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [starting, setStarting] = useState(false)
  const [error, setError] = useState("")

  const doc = data.docs.find((d) => d.id === id)
  const shown = version ?? doc?.current_version ?? 1
  // Opening the document marks the reviewer's assignment as in progress.
  const pending = tasks.find((t) => t.doc.id === id && t.actionable && t.assignment.kind === "reviewer" && t.assignment.status === "pending")?.review.id
  useEffect(() => { if (pending) run("start_review", { p_review: pending }).then(reload).catch((e) => setError(e.message)) }, [pending, reload])

  if (!doc) return <Card><Empty>This document does not exist or you do not have access to it.</Empty></Card>
  const versions = data.versions.filter((v) => v.document_id === id)
  const file = versions.find((v) => v.version === shown)
  const review = data.reviews.find((r) => r.document_id === id && r.version === shown && r.status !== "cancelled")
  const comments = data.comments.filter((c) => c.document_id === id && c.version === shown)
  const owner = doc.owner_id === me.id
  const busyReview = data.reviews.some((r) => r.document_id === id && (r.status === "open" || r.status === "awaiting_approval"))

  async function newVersion(f?: File) {
    if (!f) return
    if (busyReview && !window.confirm("This closes the review in progress. Upload the new version?")) return
    try { const path = await uploadPdf(me.id, f); await run("add_version", { p_doc: id, p_path: path, p_file_name: f.name }); setVersion(null); setPage(1); await reload() }
    catch (e) { setError(e instanceof Error ? e.message : "Upload failed") }
  }

  return (
    <>
      <PageTitle title={doc.title} hint={[doc.category, `Owner: ${nameOf(doc.owner_id)}`, doc.description].filter(Boolean).join(" · ")}>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={doc.status} />
          <Select aria-label="Version" className="w-32" value={shown} onChange={(e) => { setVersion(Number(e.target.value)); setPage(1); setSelection(null) }}>
            {versions.map((v) => <option key={v.id} value={v.version}>Version {v.version}</option>)}
          </Select>
          {owner && (
            <label className="inline-flex h-11 cursor-pointer items-center rounded-lg border border-primary bg-white px-4 font-semibold text-primary focus-within:outline-2">
              Upload new version
              <input type="file" accept="application/pdf" className="sr-only" onChange={(e) => { newVersion(e.target.files?.[0]); e.target.value = "" }} />
            </label>
          )}
          {owner && !busyReview && <Button onClick={() => setStarting(true)}>Start review</Button>}
        </div>
      </PageTitle>
      <ErrorNote>{error}</ErrorNote>
      {starting && <ReviewForm doc={doc} onDone={() => setStarting(false)} />}
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        {file && <PdfViewer path={file.file_path} page={page} setPage={setPage} comments={comments} activeId={activeId} onPick={setActiveId}
          onSelect={review && (review.status === "open" || review.status === "awaiting_approval") ? setSelection : undefined} />}
        <div className="flex flex-col gap-5">
          {review ? <ReviewPanel doc={doc} review={review} /> : <Card><Empty>No review has been started for this version.</Empty></Card>}
          <CommentsPanel doc={doc} review={review} comments={comments} selection={selection} clearSelection={() => setSelection(null)}
            activeId={activeId} onPick={(c) => { setPage(c.page ?? 1); setActiveId(c.id) }} />
        </div>
      </div>
      <Card>
        <h2 className="mb-2 text-lg font-bold">History</h2>
        <ul className="flex flex-col gap-1.5">
          {data.activity.filter((a) => a.document_id === id).map((a) => <li key={a.id}><strong>{nameOf(a.actor_id)}</strong> · {a.action} <span className="text-muted">· {fmtDateTime(a.created_at)}</span></li>)}
        </ul>
      </Card>
    </>
  )
}
