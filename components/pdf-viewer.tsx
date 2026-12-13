"use client"
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from "lucide-react"
import type { PDFDocumentProxy } from "pdfjs-dist"
import { useEffect, useRef, useState } from "react"
import { supabase } from "@/lib/supabase"
import type { Comment, Rect } from "@/lib/types"
import { Button, ErrorNote } from "./ui"

export type Selection = { page: number; quote: string; rects: Rect[] }

export function PdfViewer({ path, page, setPage, comments, activeId, onPick, onSelect }: {
  path: string; page: number; setPage: (p: number) => void; comments: Comment[]; activeId: string | null
  onPick: (id: string) => void; onSelect?: (s: Selection) => void
}) {
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null)
  const [zoom, setZoom] = useState(1.2)
  const [error, setError] = useState("")
  const canvas = useRef<HTMLCanvasElement>(null)
  const text = useRef<HTMLDivElement>(null)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let stop = false
    setPdf(null); setError("")
    ;(async () => {
      const lib = await import("pdfjs-dist")
      lib.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString()
      const { data, error } = await supabase.storage.from("documents").download(path)
      if (error) throw new Error(error.message)
      const doc = await lib.getDocument({ data: await data.arrayBuffer() }).promise
      if (!stop) setPdf(doc)
    })().catch((e) => !stop && setError(`Could not open the document: ${e.message}`))
    return () => { stop = true }
  }, [path])

  useEffect(() => {
    if (!pdf || page > pdf.numPages) return
    let stop = false
    let task: { cancel: () => void } | undefined
    ;(async () => {
      const lib = await import("pdfjs-dist")
      const p = await pdf.getPage(page)
      if (stop || !canvas.current || !text.current || !box.current) return
      const viewport = p.getViewport({ scale: zoom })
      const ratio = window.devicePixelRatio || 1
      const c = canvas.current
      c.width = viewport.width * ratio; c.height = viewport.height * ratio
      box.current.style.width = c.style.width = `${viewport.width}px`
      box.current.style.height = c.style.height = `${viewport.height}px`
      box.current.style.setProperty("--scale-factor", String(zoom))
      const render = p.render({ canvasContext: c.getContext("2d")!, viewport, transform: ratio !== 1 ? [ratio, 0, 0, ratio, 0, 0] : undefined })
      task = render
      text.current.replaceChildren()
      await render.promise
      if (stop) return
      await new lib.TextLayer({ textContentSource: await p.getTextContent(), container: text.current, viewport }).render()
    })().catch((e) => { if (e?.name !== "RenderingCancelledException") setError(e.message) })
    return () => { stop = true; task?.cancel() }
  }, [pdf, page, zoom])

  // Positions are stored as fractions of the page, so highlights stay in place at any zoom.
  function selected() {
    const s = window.getSelection()
    if (!onSelect || !s || s.isCollapsed || !box.current || !text.current?.contains(s.anchorNode)) return
    const page_ = box.current.getBoundingClientRect()
    const rects = Array.from(s.getRangeAt(0).getClientRects()).filter((r) => r.width > 1).slice(0, 40)
      .map((r) => ({ x: (r.left - page_.left) / page_.width, y: (r.top - page_.top) / page_.height, w: r.width / page_.width, h: r.height / page_.height }))
    if (rects.length) onSelect({ page, quote: s.toString().trim().slice(0, 500), rects })
  }

  const pages = pdf?.numPages ?? 1
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <Button size="sm" variant="ghost" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage(page - 1)}><ChevronLeft size={18} /></Button>
          <span>Page {page} of {pdf ? pages : "…"}</span>
          <Button size="sm" variant="ghost" aria-label="Next page" disabled={page >= pages} onClick={() => setPage(page + 1)}><ChevronRight size={18} /></Button>
        </div>
        <div className="flex items-center gap-1">
          <Button size="sm" variant="ghost" aria-label="Zoom out" disabled={zoom <= 0.6} onClick={() => setZoom((z) => z - 0.2)}><ZoomOut size={18} /></Button>
          <span className="w-12 text-center">{Math.round(zoom * 100)}%</span>
          <Button size="sm" variant="ghost" aria-label="Zoom in" disabled={zoom >= 2.4} onClick={() => setZoom((z) => z + 0.2)}><ZoomIn size={18} /></Button>
        </div>
      </div>
      <ErrorNote>{error}</ErrorNote>
      <div className="max-h-[75vh] overflow-auto rounded-xl border border-border bg-subtle p-4" onContextMenu={(e) => e.preventDefault()}>
        <div ref={box} className="relative mx-auto bg-white shadow-card" onMouseUp={selected} onKeyUp={selected}>
          <canvas ref={canvas} />
          <div ref={text} className="textLayer" />
          {comments.filter((c) => c.page === page && !c.resolved_at).flatMap((c) =>
            (c.rects ?? []).map((r, i) => (
              <button key={c.id + i} aria-label={`Show comment on “${c.quote}”`} onClick={() => onPick(c.id)}
                className={`absolute mix-blend-multiply ${activeId === c.id ? "bg-accent/70" : "bg-accent/35"}`}
                style={{ left: `${r.x * 100}%`, top: `${r.y * 100}%`, width: `${r.w * 100}%`, height: `${r.h * 100}%` }} />
            )))}
        </div>
      </div>
    </div>
  )
}
