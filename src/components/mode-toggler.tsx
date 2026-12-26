"use client"

import * as React from "react"
import { Moon, Sun, Monitor } from "lucide-react"
import { useTheme } from "next-themes"

const modes = ["light", "dark", "system"] as const

const modeConfig = {
  light: { icon: Sun, label: "Light" },
  dark: { icon: Moon, label: "Dark" },
  system: { icon: Monitor, label: "System" },
} as const

export function ModeToggle() {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = React.useState(false)

  React.useEffect(() => setMounted(true), [])

  const currentMode = (mounted && theme && theme in modeConfig)
    ? (theme as keyof typeof modeConfig)
    : "system"

  const cycle = () => {
    const idx = modes.indexOf(currentMode)
    setTheme(modes[(idx + 1) % modes.length])
  }

  const { icon: Icon, label } = modeConfig[currentMode]

  return (
    <button
      onClick={cycle}
      className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-md text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      aria-label={`Theme: ${label}. Click to change.`}
      title={`Theme: ${label}`}
    >
      <Icon className="h-[1.125rem] w-[1.125rem]" />
    </button>
  )
}
