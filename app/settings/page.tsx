"use client"
import { useState } from "react"
import { useApp } from "@/components/app-shell"
import { Button, Card, ErrorNote, Field, Input, PageTitle, Table } from "@/components/ui"
import { run } from "@/lib/data"

export default function Settings() {
  const { me, data, reload } = useApp()
  const [name, setName] = useState(me.full_name)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  return (
    <>
      <PageTitle title="Settings" hint="Your profile and the people with access." />
      <Card className="max-w-md">
        <form className="flex flex-col gap-3" onSubmit={async (e) => {
          e.preventDefault(); setError(""); setMessage("")
          try { await run("update_my_name", { p_name: name }); await reload(); setMessage("Saved") }
          catch (err) { setError(err instanceof Error ? err.message : "Could not save") }
        }}>
          <Field label="Your name"><Input value={name} onChange={(e) => setName(e.target.value)} required /></Field>
          <Field label="Email"><Input value={me.email} disabled /></Field>
          <ErrorNote>{error}</ErrorNote>
          <div className="flex items-center gap-3"><Button type="submit">Save</Button><span role="status" className="text-success">{message}</span></div>
        </form>
      </Card>
      {me.role === "analyst" && (
        <Card>
          <h2 className="mb-2 text-lg font-bold">People</h2>
          <p className="mb-3 text-muted">To invite someone, add them in Supabase under Authentication → Users.</p>
          <Table head={["Name", "Email", "Account type"]}>
            {data.profiles.map((p) => <tr key={p.id}><td>{p.full_name}</td><td>{p.email}</td><td>{p.role === "analyst" ? "Analyst" : "Reviewer"}</td></tr>)}
          </Table>
        </Card>
      )}
    </>
  )
}
