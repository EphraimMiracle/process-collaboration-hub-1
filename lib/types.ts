export type Profile = { id: string; email: string; full_name: string; role: "analyst" | "member" }
export type DocStatus =
  | "draft" | "awaiting_review" | "in_review" | "awaiting_approval"
  | "reviewed" | "approved" | "rejected" | "changes_requested"
export type Doc = {
  id: string; title: string; description: string; category: string; owner_id: string
  status: DocStatus; current_version: number; created_at: string; updated_at: string
}
export type Version = { id: string; document_id: string; version: number; file_path: string; file_name: string; created_at: string }
export type Review = {
  id: string; document_id: string; version: number; instructions: string; due_date: string
  sequence: "parallel" | "sequential"
  status: "open" | "awaiting_approval" | "completed" | "closed" | "cancelled"; created_at: string
}
export type Assignment = {
  id: string; review_id: string; user_id: string; kind: "reviewer" | "approver"; position: number
  status: "pending" | "in_progress" | "submitted"; outcome: string | null; note: string
  assigned_at: string; decided_at: string | null
}
export type Rect = { x: number; y: number; w: number; h: number }
export type Comment = {
  id: string; document_id: string; review_id: string; version: number; parent_id: string | null
  author_id: string; page: number | null; quote: string | null; rects: Rect[] | null
  body: string; resolved_at: string | null; created_at: string
}
export type Notification = { id: string; document_id: string | null; message: string; read_at: string | null; created_at: string }
export type Activity = { id: string; document_id: string; actor_id: string; action: string; created_at: string }
