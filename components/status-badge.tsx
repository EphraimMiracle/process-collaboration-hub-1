import { Check, Clock, Eye, FileText, RotateCcw, ShieldCheck, X, AlertTriangle } from "lucide-react"
import { cn } from "@/lib/utils"

const neutral = "border-input bg-subtle text-muted"
const warning = "border-olive bg-warning-soft text-warning-text"
const info = "border-primary bg-primary-soft text-primary"
const good = "border-success bg-success-soft text-[#2b564a]"
const bad = "border-danger bg-danger-soft text-danger"

export const statusInfo: Record<string, { label: string; tone: string; Icon: typeof Check }> = {
  draft: { label: "Draft", tone: neutral, Icon: FileText },
  awaiting_review: { label: "Awaiting review", tone: warning, Icon: Clock },
  in_review: { label: "In review", tone: info, Icon: Eye },
  awaiting_approval: { label: "Awaiting approval", tone: info, Icon: ShieldCheck },
  reviewed: { label: "Reviewed", tone: good, Icon: Check },
  approved: { label: "Approved", tone: good, Icon: Check },
  rejected: { label: "Rejected", tone: bad, Icon: X },
  changes_requested: { label: "Changes requested", tone: warning, Icon: RotateCcw },
  pending: { label: "Pending", tone: warning, Icon: Clock },
  in_progress: { label: "In progress", tone: info, Icon: Eye },
  submitted: { label: "Submitted", tone: good, Icon: Check },
  overdue: { label: "Overdue", tone: bad, Icon: AlertTriangle },
  waiting: { label: "Not your turn yet", tone: neutral, Icon: Clock },
  open: { label: "Open", tone: info, Icon: Eye },
  completed: { label: "Ready to close", tone: good, Icon: Check },
  closed: { label: "Closed", tone: neutral, Icon: Check },
  cancelled: { label: "Cancelled", tone: neutral, Icon: X },
}

export function StatusBadge({ status }: { status: string }) {
  const s = statusInfo[status] ?? statusInfo.draft
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-[3px] text-[13px] font-semibold", s.tone)}>
      <s.Icon size={12} aria-hidden /> {s.label}
    </span>
  )
}
