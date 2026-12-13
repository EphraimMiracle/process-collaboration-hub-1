"use client"
import Link from "next/link"
import { useState } from "react"
import { useApp } from "@/components/app-shell"
import { StatusBadge } from "@/components/status-badge"
import { Button, Card, Empty, PageTitle, Table, buttonClass } from "@/components/ui"
import { fmtDate } from "@/lib/utils"

const tabs = [["all", "All"], ["pending", "Pending"], ["in_progress", "In progress"], ["submitted", "Submitted"], ["overdue", "Overdue"]]

export default function MyReviews() {
  const { tasks, nameOf } = useApp()
  const [tab, setTab] = useState("all")
  const list = tasks.filter((t) => tab === "all" || t.state === tab)
  return (
    <>
      <PageTitle title="My Reviews" hint="Documents assigned to you for review." />
      <Card className="flex flex-col gap-4">
        <div className="flex flex-wrap gap-2">
          {tabs.map(([key, label]) => <Button key={key} size="sm" variant={tab === key ? "default" : "ghost"} aria-pressed={tab === key} onClick={() => setTab(key)}>{label}</Button>)}
        </div>
        {list.length === 0 ? <Empty>Nothing here.</Empty> : (
          <Table head={["Document", "Owner", "Assigned", "Due", "Status", "Action"]}>
            {list.map((t) => (
              <tr key={t.assignment.id}>
                <td className="font-semibold">{t.doc.title}</td>
                <td>{nameOf(t.doc.owner_id)}</td>
                <td className="whitespace-nowrap">{fmtDate(t.assignment.assigned_at)}</td>
                <td className="whitespace-nowrap">{fmtDate(t.review.due_date)}</td>
                <td><StatusBadge status={t.state} /></td>
                <td><Link href={`/documents/${t.doc.id}`} className={buttonClass({ size: "sm", variant: t.actionable ? "default" : "outline" })}>{t.actionable ? "Review" : "Open"}</Link></td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </>
  )
}
