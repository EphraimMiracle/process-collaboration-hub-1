"use client"
import Link from "next/link"
import { useApp } from "@/components/app-shell"
import { Card, Empty, PageTitle, Table } from "@/components/ui"
import { fmtDateTime } from "@/lib/utils"

export default function ActivityHistory() {
  const { data, nameOf } = useApp()
  return (
    <>
      <PageTitle title="Activity History" hint="Who did what, and when, on documents you can see." />
      <Card>
        {data.activity.length === 0 ? <Empty>No activity yet.</Empty> : (
          <Table head={["When", "Person", "Action", "Document"]}>
            {data.activity.map((a) => (
              <tr key={a.id}>
                <td className="whitespace-nowrap">{fmtDateTime(a.created_at)}</td>
                <td>{nameOf(a.actor_id)}</td>
                <td>{a.action}</td>
                <td><Link href={`/documents/${a.document_id}`} className="text-primary hover:underline">{data.docs.find((d) => d.id === a.document_id)?.title}</Link></td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </>
  )
}
