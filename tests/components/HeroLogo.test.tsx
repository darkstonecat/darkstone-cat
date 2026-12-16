import { describe, it, expect, vi } from 'vitest'
import { render } from '@testing-library/react'
import type { ReactNode } from 'react'

const authState = vi.hoisted(() => ({
  value: { user: null as { id: string } | null, role: null as string | null, loading: false },
}))

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))
vi.mock('@/i18n/routing', () => ({
  Link: ({ children, href, ...rest }: any) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}))
// Render motion.<tag> as the plain tag; scroll values are not needed here.
vi.mock('motion/react-client', async () => {
  const React = await import('react')
  const tag = (name: string) => {
    const Tag = ({ children, style: _style, ...props }: { children?: ReactNode; style?: unknown }) =>
      React.createElement(name, props, children)
    Tag.displayName = `m.${name}`
    return Tag
  }
  return { section: tag('section'), div: tag('div'), h1: tag('h1') }
})
vi.mock('motion/react', () => ({
  useScroll: () => ({ scrollYProgress: 0 }),
  useTransform: () => 0,
}))
vi.mock('@/hooks/usePrefersReducedMotion', () => ({ usePrefersReducedMotion: () => false }))
vi.mock('@/hooks/useAuthUser', () => ({ useAuthUser: () => authState.value }))

import Hero from '@/components/home/Hero'
import { HERO_LOGO_WIDTHS } from '@/lib/hero-logo'

describe('home hero logo', () => {
  it('serves pre-encoded AVIF first with a WebP fallback, never the image optimizer', () => {
    const { container } = render(<Hero />)
    const picture = container.querySelector('picture')
    expect(picture).not.toBeNull()
    const source = picture!.querySelector('source')
    expect(source?.getAttribute('type')).toBe('image/avif')
    const img = picture!.querySelector('img')!
    expect(img.getAttribute('alt')).toBe('Darkstone Catalunya Logo')
    expect(img.getAttribute('fetchpriority')).toBe('high')
    expect(img.getAttribute('loading')).not.toBe('lazy')

    for (const w of HERO_LOGO_WIDTHS) {
      expect(source!.getAttribute('srcset')).toContain(`/images/hero-logo/logo-${w}.avif ${w}w`)
      expect(img.getAttribute('srcset')).toContain(`/images/hero-logo/logo-${w}.webp ${w}w`)
    }
    expect(container.innerHTML).not.toContain('/_next/image')
  })

  it('every listed width exists in public/', async () => {
    const { existsSync } = await import('node:fs')
    for (const w of HERO_LOGO_WIDTHS) {
      for (const ext of ['avif', 'webp']) {
        expect(existsSync(`public/images/hero-logo/logo-${w}.${ext}`), `logo-${w}.${ext}`).toBe(true)
      }
    }
  })
})
