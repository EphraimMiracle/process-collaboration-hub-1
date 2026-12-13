"use client"
import { useState } from "react"
import { run, uploadPdf } from "@/lib/data"
import { useApp } from "./app-shell"
import { Button, Card, ErrorNote, Field, Input, Textarea } from "./ui"

export function UploadForm({ onDone }: { onDone: () => void }) {
  const { me, reload } = useApp()
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const files = form.getAll("files") as File[]
    const title = String(form.get("title")).trim()
    setBusy(true); setError("")
    try {
      for (const file of files) {
        const path = await uploadPdf(me.id, file)
        await run("create_document", {
          p_title: files.length === 1 && title ? title : file.name.replace(/\.pdf$/i, ""),
          p_description: String(form.get("description")), p_category: String(form.get("category")),
          p_path: path, p_file_name: file.name,
        })
      }
      await reload(); onDone()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed"); await reload()
    } finally { setBusy(false) }
  }

  return (
    <Card>
      <h2 className="mb-3 text-lg font-bold">Upload documents</h2>
      <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
        <Field label="PDF files (you can choose several)"><Input name="files" type="file" accept="application/pdf" multiple required className="py-2" /></Field>
        <Field label="Title (single file only, optional)"><Input name="title" /></Field>
        <Field label="Category"><Input name="category" placeholder="For example: Compliance" /></Field>
        <Field label="Description"><Textarea name="description" /></Field>
        <div className="flex flex-col gap-2 md:col-span-2">
          <ErrorNote>{error}</ErrorNote>
          <div className="flex gap-2">
            <Button type="submit" disabled={busy}>{busy ? "Uploading…" : "Upload"}</Button>
            <Button variant="ghost" onClick={onDone}>Cancel</Button>
          </div>
        </div>
      </form>
    </Card>
  )
}
