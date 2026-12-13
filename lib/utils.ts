import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs))

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" })
const time = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" })
export const fmtDate = (value: string) => day.format(new Date(value))
export const fmtDateTime = (value: string) => time.format(new Date(value))
export const today = () => new Date().toLocaleDateString("en-CA")
export const isOverdue = (due: string) => due < today()
