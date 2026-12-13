"use client"
import { useCallback, useEffect, useState } from "react"
import { supabase } from "./supabase"
import type { Activity, Assignment, Comment, Doc, Notification, Profile, Review, Version } from "./types"

export type Data = {
  profiles: Profile[]; docs: Doc[]; versions: Version[]; reviews: Review[]; assignments: Assignment[]
  comments: Comment[]; notifications: Notification[]; activity: Activity[]
}
const empty: Data = { profiles: [], docs: [], versions: [], reviews: [], assignments: [], comments: [], notifications: [], activity: [] }

async function rows<T>(table: string, order: string, ascending = false, limit = 1000): Promise<T[]> {
  const { data, error } = await supabase.from(table).select("*").order(order, { ascending }).limit(limit)
  if (error) throw new Error(error.message)
  return data as T[]
}

export async function loadData(): Promise<Data> {
  const [profiles, docs, versions, reviews, assignments, comments, notifications, activity] = await Promise.all([
    rows<Profile>("profiles", "full_name", true), rows<Doc>("documents", "updated_at"), rows<Version>("document_versions", "version"),
    rows<Review>("reviews", "created_at"), rows<Assignment>("assignments", "position", true), rows<Comment>("comments", "created_at", true),
    rows<Notification>("notifications", "created_at", false, 100), rows<Activity>("activity", "created_at", false, 300),
  ])
  return { profiles, docs, versions, reviews, assignments, comments, notifications, activity }
}

export function useLoader() {
  const [data, setData] = useState<Data>(empty)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const reload = useCallback(async () => {
    try { setData(await loadData()); setError("") }
    catch (e) { setError(e instanceof Error ? e.message : "Could not load data") }
    finally { setLoading(false) }
  }, [])
  useEffect(() => {
    reload()
    // refresh every 30 seconds and whenever the tab is reopened
    const timer = setInterval(reload, 30000)
    window.addEventListener("focus", reload)
    return () => { clearInterval(timer); window.removeEventListener("focus", reload) }
  }, [reload])
  return { data, loading, error, reload }
}

/** Runs a database workflow function and throws a readable error. */
export async function run(fn: string, args: Record<string, unknown> = {}) {
  const { data, error } = await supabase.rpc(fn, args)
  if (error) throw new Error(error.message)
  return data
}

export async function uploadPdf(userId: string, file: File) {
  if (file.type !== "application/pdf") throw new Error(`${file.name}: only PDF files are supported for now`)
  if (file.size > 20 * 1024 * 1024) throw new Error(`${file.name}: the file is larger than 20 MB`)
  const path = `${userId}/${crypto.randomUUID()}.pdf`
  const { error } = await supabase.storage.from("documents").upload(path, file, { contentType: "application/pdf" })
  if (error) throw new Error(error.message)
  return path
}
