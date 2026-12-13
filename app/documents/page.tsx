"use client"
import { Upload } from "lucide-react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { Suspense, useEffect, useState } from "react"
import { useApp } from "@/components/app-shell"
import { StatusBadge, statusInfo } from "@/components/status-badge"
import { Button, Card, Empty, Input, PageTitle, Select, Table } from "@/components/ui"
import { UploadForm } from "@/components/upload-form"
import { fmtDate } from "@/lib/utils"

function Documents() {
  const { me, data, nameOf } = useApp()
  const params = useSearchParams()
  const [q, setQ] = useState("")
  const [status, setStatus] = useState("")
  const [sort, setSort] = useState("updated")
  const [uploading, setUploading] = useState(false)
  useEffect(() => { setQ(params.get("q") ?? ""); if (params.get("upload")) setUploading(true) }, [params])

  const list = data.docs
    .filter((d) => (!status || d.status === status) && `${d.title} ${d.category} ${d.description}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => sort === "title" ? a.title.localeCompare(b.title) : b.updated_at.localeCompare(a.updated_at))

  return (
    <>
      <PageTitle title="Process Documents" hint="Documents you own or have been asked to review.">
        {me.role === "analyst" && <Button onClick={() => setUploading(true)}><Upload size={18} aria-hidden /> Upload document</Button>}
      </PageTitle>
      {uploading && me.role === "analyst" && <UploadForm onDone={() => setUploading(false)} />}
      <Card className="flex flex-col gap-4">
        <div className="flex flex-wrap gap-3">
          <Input aria-label="Filter by name" placeholder="Filter by name or category" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-xs" />
          <Select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} className="max-w-52">
            <option value="">All statuses</option>
            {["draft","awaiting_review","in_review","reviewed"].map((s) => <option key={s} value={s}>{statusInfo[s].label}</option>)}
          </Select>
          <Select aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value)} className="max-w-52">
            <option value="updated">Last updated</option>
            <option value="title">Name</option>
          </Select>
        </div>
        {list.length === 0 ? <Empty>No documents match.</Empty> : (
          <Table head={["Document", "Category", "Owner", "Version", "Status", "Uploaded", "Last updated"]}>
            {list.map((d) => (
              <tr key={d.id}>
                <td className="font-semibold"><Link href={`/documents/${d.id}`} className="text-primary hover:underline">{d.title}</Link></td>
                <td>{d.category || "—"}</td>
                <td>{nameOf(d.owner_id)}</td>
                <td>v{d.current_version}</td>
                <td><StatusBadge status={d.status} /></td>
                <td className="whitespace-nowrap">{fmtDate(d.created_at)}</td>
                <td className="whitespace-nowrap">{fmtDate(d.updated_at)}</td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </>
  )
}

export default function Page() {
  return <Suspense><Documents /></Suspense>
}
