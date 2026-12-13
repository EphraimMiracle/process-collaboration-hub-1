// Small shadcn-style building blocks shared by every screen.
import { cva, type VariantProps } from "class-variance-authority"
import type { ComponentProps } from "react"
import { cn } from "@/lib/utils"

const button = cva("inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg border font-semibold disabled:opacity-50", {
  variants: {
    variant: {
      default: "border-primary bg-primary text-white hover:bg-primary-hover",
      outline: "border-primary bg-white text-primary hover:bg-primary-soft",
      accent: "border-accent bg-accent font-bold text-foreground",
      ghost: "border-transparent text-primary hover:bg-primary-soft",
      danger: "border-danger bg-white text-danger hover:bg-danger-soft",
    },
    size: { default: "h-11 px-4", sm: "h-9 px-3" },
  },
  defaultVariants: { variant: "default", size: "default" },
})
export function Button({ className, variant, size, ...props }: ComponentProps<"button"> & VariantProps<typeof button>) {
  return <button type="button" className={cn(button({ variant, size }), className)} {...props} />
}
export const buttonClass = button

export function Card({ className, ...props }: ComponentProps<"section">) {
  return <section className={cn("rounded-2xl border border-border bg-white p-5 shadow-card", className)} {...props} />
}

const field = "w-full rounded-lg border border-input bg-white px-3 text-foreground"
export const Input = ({ className, ...p }: ComponentProps<"input">) => <input className={cn(field, "h-11", className)} {...p} />
export const Textarea = ({ className, ...p }: ComponentProps<"textarea">) => <textarea className={cn(field, "min-h-20 py-2", className)} {...p} />
export const Select = ({ className, ...p }: ComponentProps<"select">) => <select className={cn(field, "h-11", className)} {...p} />

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="flex flex-col gap-1.5 font-semibold">{label}<span className="font-normal">{children}</span></label>
}

export function PageTitle({ title, hint, children }: { title: string; hint?: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="text-[30px] leading-9 font-bold tracking-[-0.02em]">{title}</h1>
        {hint && <p className="mt-1 text-base leading-6 text-muted">{hint}</p>}
      </div>
      {children}
    </div>
  )
}

export const Empty = ({ children }: { children: React.ReactNode }) => <p className="py-8 text-center text-muted">{children}</p>
export const ErrorNote = ({ children }: { children: React.ReactNode }) =>
  children ? <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-danger">{children}</p> : null

/** A plain table that scrolls sideways on small screens. */
export function Table({ head, children }: { head: string[]; children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[600px] border-separate border-spacing-0 text-left [&_td]:border-b [&_td]:border-border [&_td]:px-3 [&_td]:py-3 [&_tbody_tr:last-child_td]:border-b-0">
        <thead>
          <tr>{head.map((h) => <th key={h} scope="col" className="border-b border-border bg-subtle px-3 py-2 text-[13px] font-semibold text-muted">{h}</th>)}</tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  )
}
