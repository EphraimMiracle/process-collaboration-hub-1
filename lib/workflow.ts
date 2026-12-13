// Which assignments need the signed-in user's attention.
import type { Assignment, Doc, Review } from "./types"

export type Task = { assignment: Assignment; review: Review; doc: Doc; actionable: boolean; state: "pending" | "in_progress" | "submitted" | "overdue" | "waiting" }

export function myTasks(userId: string, docs: Doc[], reviews: Review[], assignments: Assignment[]): Task[] {
  return assignments
    .filter((a) => a.user_id === userId)
    .flatMap((assignment) => {
      const review = reviews.find((r) => r.id === assignment.review_id)
      const doc = review && docs.find((d) => d.id === review.document_id)
      if (!review || !doc || review.status === "cancelled") return []
      const done = assignment.status === "submitted"
      const earlierOutstanding =
        review.sequence === "sequential" &&
        assignments.some((o) => o.review_id === review.id && o.kind === "reviewer" && o.position < assignment.position && o.status !== "submitted")
      const stageOpen =
        assignment.kind === "reviewer" ? review.status === "open" && !earlierOutstanding : review.status === "awaiting_approval"
      // A finished or closed review no longer asks anything of people who had not responded.
      if (!done && (review.status === "completed" || review.status === "closed")) return []
      const actionable = !done && stageOpen
      const state = done ? "submitted" : !actionable ? "waiting" : review.due_date < new Date().toLocaleDateString("en-CA") ? "overdue" : assignment.status
      return [{ assignment, review, doc, actionable, state } satisfies Task]
    })
    .sort((a, b) => a.review.due_date.localeCompare(b.review.due_date))
}
