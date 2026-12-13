"use client"
import Link from "next/link"
import { useApp } from "@/components/app-shell"
import { StatusBadge } from "@/components/status-badge"
import { Card, Empty, PageTitle, Table } from "@/components/ui"
import { fmtDate } from "@/lib/utils"

export default function Requests() {
  const { me, data, nameOf } = useApp()
  const mine = data.reviews.filter((r) => data.docs.find((d) => d.id === r.document_id)?.owner_id === me.id)
  return (
    <>
      <PageTitle title="Review Requests" hint="Reviews you have started and who still needs to act." />
      <Card>
        {mine.length === 0 ? <Empty>You have not started any reviews.</Empty> : (
          <Table head={["Document", "Owner", "Reviewers", "Started", "Due", "Review status"]}>
            {mine.map((r) => {
              const doc = data.docs.find((d) => d.id === r.document_id)!
              const people = data.assignments.filter((a) => a.review_id === r.id)
              const names = (kind: string) => people.filter((a) => a.kind === kind).map((a) => <div key={a.id} className="whitespace-nowrap">{a.status === "submitted" ? "✓" : "○"} {nameOf(a.user_id)}</div>)
              return (
                <tr key={r.id}>
                  <td className="font-semibold"><Link href={`/documents/${doc.id}`} className="text-primary hover:underline">{doc.title}</Link> <span className="font-normal text-muted">v{r.version}</span></td>
                  <td>{nameOf(doc.owner_id)}</td>
                  <td>{names("reviewer")}</td>
                  <td className="whitespace-nowrap">{fmtDate(r.created_at)}</td>
                  <td className="whitespace-nowrap">{fmtDate(r.due_date)}</td>
                  <td><StatusBadge status={r.status} /></td>
                </tr>
              )
            })}
          </Table>
        )}
      </Card>
    </>
  )
}
