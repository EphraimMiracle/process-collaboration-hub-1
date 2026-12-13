import type { Metadata } from "next"
import localFont from "next/font/local"
import { AppShell } from "@/components/app-shell"
import "./globals.css"

const inter = localFont({ src: "./inter.woff2", variable: "--font-inter", weight: "100 900" })

export const metadata: Metadata = { title: "Process Collaboration Hub" }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  )
}
