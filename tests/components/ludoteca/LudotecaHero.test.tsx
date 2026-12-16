import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

vi.mock('next-intl', () => ({
  useTranslations: vi.fn(() => (key: string) => key),
}))

import LudotecaHero from '@/components/ludoteca/LudotecaHero'

describe('LudotecaHero', () => {
  it('renders the descriptive heading and the visible intro paragraph', () => {
    render(<LudotecaHero count="hero_count" />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('hero_title')
    expect(screen.getByText('hero_intro')).toBeVisible()
  })

  it('shows the count slot', () => {
    render(<LudotecaHero count="hero_count" />)
    expect(screen.getByText('hero_count')).toBeInTheDocument()
  })
})

describe('ludoteca hero title', () => {
  it.each(['ca', 'es', 'en'])('keeps the place name with its preposition when it wraps (%s)', async (locale) => {
    const messages = (await import(`@/messages/${locale}.json`)).default
    expect(messages.ludoteca.hero_title).toMatch(/ (a|en|in) Terrassa$/)
  })
})
