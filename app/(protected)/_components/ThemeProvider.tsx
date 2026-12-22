'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import { THEME_BAR_COLORS } from '@/lib/theme-colors'

// 2026-12 リニューアル: 野球の情景から作った4テーマ ＋ 自動（OSの明暗でデーゲーム／ナイター）
export type Theme = 'day' | 'night' | 'board' | 'field' | 'system'

const THEME_CLASSES = ['day', 'night', 'board', 'field'] as const

// 旧テーマ（9種）を保存している端末は、近い新テーマへ移す
const LEGACY_MAP: Record<string, Theme> = {
  light: 'day', dark: 'night', abema: 'night', nintendo: 'day',
  hnf: 'day', htg: 'day', tys: 'day', trg: 'day',
}

export function normalizeTheme(v: string | null): Theme {
  if (v === 'day' || v === 'night' || v === 'board' || v === 'field' || v === 'system') return v
  if (v && LEGACY_MAP[v]) return LEGACY_MAP[v]
  return 'system'
}

interface ThemeContextValue {
  theme: Theme
  setTheme: (theme: Theme) => void
}

export const ThemeContext = createContext<ThemeContextValue>({
  theme: 'system',
  setTheme: () => {},
})

export function useTheme() {
  return useContext(ThemeContext)
}

function applyTheme(theme: Theme) {
  const root = document.documentElement
  // 旧テーマのクラスが残っていても外す
  root.classList.remove(...THEME_CLASSES, 'dark', 'abema', 'nintendo', 'hnf', 'htg', 'tys', 'trg')
  const resolved = theme === 'system'
    ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'night' : 'day')
    : theme
  root.classList.add(resolved)
  // U-12: 画面上端の帯もテーマの背景色に合わせる
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_BAR_COLORS[resolved])
}

export default function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>('system')

  useEffect(() => {
    try {
      const raw = localStorage.getItem('theme')
      const t = normalizeTheme(raw)
      if (raw !== t) localStorage.setItem('theme', t)
      setThemeState(t)
    } catch {}
  }, [])

  useEffect(() => {
    applyTheme(theme)

    // systemの場合はOSの変化を監視
    if (theme === 'system') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)')
      const handler = () => applyTheme('system')
      mq.addEventListener('change', handler)
      return () => mq.removeEventListener('change', handler)
    }
  }, [theme])

  const setTheme = (newTheme: Theme) => {
    setThemeState(newTheme)
    try {
      localStorage.setItem('theme', newTheme)
    } catch {}
  }

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}
