"use client"
import { useState } from "react"
import { run } from "@/lib/data"
import type { Doc } from "@/lib/types"
import { today } from "@/lib/utils"
import { useApp } from "./app-shell"
import { Button, Card, ErrorNote, Field, Input, Select, Textarea } from "./ui"

export function ReviewForm({ doc, onDone }: { doc: Doc; onDone: () => void }) {
  const { me, data, reload } = useApp()
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const [reviewers, setReviewers] = useState<string[]>([])
  const people = data.profiles.filter((p) => p.id !== me.id)

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setBusy(true); setError("")
    try {
      await run("initiate_review", {
        p_doc: doc.id, p_instructions: String(form.get("instructions")), p_due: String(form.get("due")),
        p_sequence: String(form.get("sequence")), p_reviewers: reviewers, p_approvers: [],
      })
      await reload(); onDone()
    } catch (err) { setError(err instanceof Error ? err.message : "Could not start the review") }
    finally { setBusy(false) }
  }

  // The order people are ticked in is the review order.
  const picker = (label: string, value: string[], set: (v: string[]) => void) => (
    <fieldset className="rounded-lg border border-border p-3">
      <legend className="px-1 font-semibold">{label}</legend>
      {people.length === 0 && <p className="text-muted">Add more users in Supabase first.</p>}
      {people.map((p) => (
        <label key={p.id} className="flex min-h-9 items-center gap-2">
          <input type="checkbox" className="size-4 accent-primary" checked={value.includes(p.id)}
            onChange={(e) => set(e.target.checked ? [...value, p.id] : value.filter((x) => x !== p.id))} />
          {p.full_name} <span className="text-[13px] text-muted">{p.email}</span>
          {value.includes(p.id) && <span className="ml-auto text-[13px] font-semibold text-primary">#{value.indexOf(p.id) + 1}</span>}
        </label>
      ))}
    </fieldset>
  )

  return (
    <Card>
      <h2 className="mb-3 text-lg font-bold">Start a review of “{doc.title}”</h2>
      <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
        <div className="md:col-span-2">{picker("Reviewers", reviewers, setReviewers)}</div>
        <Field label="Due date"><Input name="due" type="date" min={today()} required /></Field>
        <Field label="Review order">
          <Select name="sequence"><option value="parallel">Everyone at the same time</option><option value="sequential">One after another</option></Select>
        </Field>
        <div className="md:col-span-2"><Field label="Instructions"><Textarea name="instructions" /></Field></div>
        <div className="flex flex-col gap-2 md:col-span-2">
          <ErrorNote>{error}</ErrorNote>
          <div className="flex gap-2">
            <Button type="submit" disabled={busy || reviewers.length === 0}>{busy ? "Starting…" : "Start review"}</Button>
            <Button variant="ghost" onClick={onDone}>Cancel</Button>
          </div>
        </div>
      </form>
    </Card>
  )
}
