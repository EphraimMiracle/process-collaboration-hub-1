"use client"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Button, Card, ErrorNote, Field, Input } from "@/components/ui"
import { supabase } from "@/lib/supabase"

// Shown only once your IT team has set up Microsoft sign-in (see README).
const microsoft = process.env.NEXT_PUBLIC_MICROSOFT_LOGIN === "true"

export default function Login() {
  const router = useRouter()
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    // Microsoft sends people back to this page, with a session or an error message.
    const url = new URL(window.location.href)
    const problem = new URLSearchParams(url.hash.slice(1)).get("error_description") ?? url.searchParams.get("error_description")
    if (problem) setError(problem)
    supabase.auth.getSession().then(({ data }) => { if (data.session) router.replace("/") })
  }, [router])

  async function signInWithMicrosoft() {
    const { error } = await supabase.auth.signInWithOAuth({ provider: "azure", options: { scopes: "email", redirectTo: `${window.location.origin}/login` } })
    if (error) setError(error.message)
  }

  async function signIn(form: FormData) {
    setBusy(true)
    const { error } = await supabase.auth.signInWithPassword({ email: String(form.get("email")), password: String(form.get("password")) })
    setBusy(false)
    if (error) setError(error.message)
    else router.replace("/")
  }
  return (
    <main className="flex min-h-screen items-center justify-center bg-primary p-4">
      <Card className="w-full max-w-sm p-7">
        <h1 className="text-2xl font-bold">Process Collaboration Hub</h1>
        <p className="mb-5 mt-1 text-muted">Sign in with the account you were invited with.</p>
        {microsoft && (
          <>
            <Button variant="outline" className="w-full" onClick={signInWithMicrosoft}>Sign in with Microsoft</Button>
            <p className="my-4 text-center text-[13px] text-muted">or use email and password</p>
          </>
        )}
        <form action={signIn} className="flex flex-col gap-4">
          <Field label="Email"><Input name="email" type="email" autoComplete="email" required /></Field>
          <Field label="Password"><Input name="password" type="password" autoComplete="current-password" required /></Field>
          <ErrorNote>{error}</ErrorNote>
          <Button type="submit" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</Button>
        </form>
      </Card>
    </main>
  )
}
