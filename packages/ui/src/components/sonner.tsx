"use client"

import { useEffect, useState, type CSSProperties } from "react"
import { Toaster as Sonner, toast, type ToasterProps } from "sonner"
import { CircleCheckIcon, InfoIcon, TriangleAlertIcon, OctagonXIcon, Loader2Icon } from "lucide-react"

function readDocumentTheme(): NonNullable<ToasterProps["theme"]> {
  if (typeof document === "undefined") return "light"
  const root = document.documentElement
  const dataTheme = root.getAttribute("data-theme")
  if (dataTheme === "dark" || root.classList.contains("dark")) return "dark"
  if (dataTheme === "light" || root.classList.contains("light")) return "light"
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
}

function useDocumentTheme(): NonNullable<ToasterProps["theme"]> {
  const [theme, setTheme] = useState<NonNullable<ToasterProps["theme"]>>("light")

  useEffect(() => {
    const root = document.documentElement
    const update = () => setTheme(readDocumentTheme())
    update()
    const observer = new MutationObserver(update)
    observer.observe(root, { attributes: true, attributeFilter: ["class", "data-theme"] })
    const media = window.matchMedia("(prefers-color-scheme: dark)")
    media.addEventListener("change", update)
    return () => {
      observer.disconnect()
      media.removeEventListener("change", update)
    }
  }, [])

  return theme
}

const Toaster = ({
  position = "top-right",
  richColors = true,
  closeButton = true,
  ...props
}: ToasterProps) => {
  const theme = useDocumentTheme()

  return (
    <Sonner
      theme={theme}
      position={position}
      richColors={richColors}
      closeButton={closeButton}
      className="toaster group"
      icons={{
        success: (
          <CircleCheckIcon className="size-4" />
        ),
        info: (
          <InfoIcon className="size-4" />
        ),
        warning: (
          <TriangleAlertIcon className="size-4" />
        ),
        error: (
          <OctagonXIcon className="size-4" />
        ),
        loading: (
          <Loader2Icon className="size-4 animate-spin" />
        ),
      }}
      style={
        {
          // Inline on the toaster: Sonner's theme sheet sets these on the same
          // element, and that sheet loads after app CSS, so :root brand tokens lose.
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius)",
          "--success-bg": "color-mix(in oklch, var(--success) 14%, var(--popover))",
          "--success-border": "color-mix(in oklch, var(--success) 42%, var(--popover))",
          "--success-text": "var(--success)",
          "--info-bg": "color-mix(in oklch, var(--primary) 10%, var(--popover))",
          "--info-border": "color-mix(in oklch, var(--primary) 32%, var(--popover))",
          "--info-text": "var(--primary)",
          "--warning-bg": "color-mix(in oklch, var(--highlight) 18%, var(--popover))",
          "--warning-border": "color-mix(in oklch, var(--highlight) 48%, var(--popover))",
          "--warning-text": "var(--foreground)",
          "--error-bg": "color-mix(in oklch, var(--destructive) 12%, var(--popover))",
          "--error-border": "color-mix(in oklch, var(--destructive) 40%, var(--popover))",
          "--error-text": "var(--destructive)",
          fontFamily: "var(--font-sans), sans-serif",
        } as CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "cn-toast",
        },
      }}
      {...props}
    />
  )
}

export { Toaster, toast }
