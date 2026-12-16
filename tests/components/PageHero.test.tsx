import { describe, it, expect } from 'vitest'
import { createRef } from 'react'
import { render, screen } from '@testing-library/react'
import PageHero from '@/components/PageHero'

describe('PageHero', () => {
  it('renders the eyebrow, the h1, the subtitle and the slot in that order', () => {
    const { container } = render(
      <PageHero eyebrow="Eyebrow" title="Title" subtitle="Subtitle">
        <p>Extra</p>
      </PageHero>
    )

    expect(screen.getByRole('heading', { level: 1, name: 'Title' })).toBeInTheDocument()
    const texts = [...container.querySelectorAll('p, h1')].map((el) => el.textContent)
    expect(texts).toEqual(['Eyebrow', 'Title', 'Subtitle', 'Extra'])
  })

  it('renders only the title when nothing else is given', () => {
    const { container } = render(<PageHero title="Title" />)

    expect(container.querySelectorAll('p')).toHaveLength(0)
    expect(screen.getByRole('heading', { level: 1 })).not.toHaveAttribute('tabindex')
  })

  it('makes the h1 focusable through headingRef', () => {
    const ref = createRef<HTMLHeadingElement>()
    render(<PageHero title="Title" headingRef={ref} />)

    expect(ref.current).toBe(screen.getByRole('heading', { level: 1 }))
    expect(ref.current).toHaveAttribute('tabindex', '-1')
  })

  it('needs no JavaScript to show its entrance (CSS animation classes, no Motion)', () => {
    render(<PageHero title="Title" subtitle="Subtitle" />)

    expect(screen.getByRole('heading', { level: 1 })).toHaveClass('animate-page-hero')
    expect(screen.getByText('Subtitle')).toHaveClass('animate-page-hero')
  })
})
