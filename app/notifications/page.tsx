"use client"
import Link from "next/link"
import { useApp } from "@/components/app-shell"
import { Button, Card, Empty, PageTitle } from "@/components/ui"
import { run } from "@/lib/data"
import { cn, fmtDateTime } from "@/lib/utils"

export default function Notifications() {
  const { data, reload } = useApp()
  return (
    <>
      <PageTitle title="Notifications" hint="Updates about your documents and assignments.">
        <Button variant="outline" disabled={!data.notifications.some((n) => !n.read_at)} onClick={() => run("mark_notifications_read").then(reload)}>Mark all as read</Button>
      </PageTitle>
      <Card>
        {data.notifications.length === 0 ? <Empty>No notifications yet.</Empty> : (
          <ul className="divide-y divide-border">
            {data.notifications.map((n) => (
              <li key={n.id}>
                <Link href={n.document_id ? `/documents/${n.document_id}` : "#"} className="flex flex-wrap items-center gap-3 py-3 hover:bg-subtle">
                  <span className={cn("size-2 rounded-full", n.read_at ? "bg-border" : "bg-primary")} />
                  <span className={cn("flex-1", !n.read_at && "font-semibold")}>{n.message}</span>
                  <span className="text-[13px] text-muted">{fmtDateTime(n.created_at)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  )
}
