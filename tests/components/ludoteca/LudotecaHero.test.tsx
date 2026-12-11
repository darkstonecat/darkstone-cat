import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

vi.mock('next-intl', () => ({
  useTranslations: vi.fn(() => (key: string) => key),
}))

import LudotecaHero from '@/components/ludoteca/LudotecaHero'

describe('LudotecaHero', () => {
  it('renders the descriptive heading and the visible intro paragraph', () => {
    render(<LudotecaHero totalGames={104} totalWithExpansions={106} />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('hero_title')
    expect(screen.getByText('hero_intro')).toBeVisible()
  })

  it('still shows the game count', () => {
    render(<LudotecaHero totalGames={104} totalWithExpansions={106} />)
    expect(screen.getByText('hero_count')).toBeInTheDocument()
  })
})
