import { describe, it, expect, vi } from 'vitest'

vi.mock('@/components/SmoothScroll', () => ({ useLenis: () => null }))
vi.mock('@/components/LanguageSwitcher', () => ({ default: () => null }))
vi.mock('@/hooks/useAuthUser', () => ({ useAuthUser: () => ({ user: null, role: null, loading: false }) }))
vi.mock('@/lib/supabase/session-actions', () => ({ signOutCurrentSession: vi.fn() }))

import { INACTIVE_LINK_OPACITY, SECTION_THEMES, SUBPAGE_THEMES } from '@/components/NavBar'

type Rgb = [number, number, number]
const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb
const luminance = (c: Rgb) => {
  const [r, g, b] = c.map((v) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a: Rgb, b: Rgb) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}
const blend = (fg: Rgb, bg: Rgb, alpha: number): Rgb =>
  fg.map((f, i) => alpha * f + (1 - alpha) * bg[i]) as Rgb

describe('NavBar inactive link contrast', () => {
  const themes = Object.entries({ ...SECTION_THEMES, ...SUBPAGE_THEMES })

  it.each(themes)('theme %s keeps 4.5:1 for inactive links', (_name, { text, bg }) => {
    const shown = blend(rgb(text), rgb(bg), INACTIVE_LINK_OPACITY)
    expect(contrast(shown, rgb(bg))).toBeGreaterThanOrEqual(4.5)
  })
})
