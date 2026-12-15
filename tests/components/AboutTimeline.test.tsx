import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import ca from '@/messages/ca.json'
import es from '@/messages/es.json'
import en from '@/messages/en.json'

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))
// Render motion.<tag> as the plain tag, without the animation props.
vi.mock('motion/react', async () => {
  const React = await import('react')
  const motion = new Proxy(
    {},
    {
      get: (_target, name: string) => {
        const Tag = ({
          children,
          initial: _initial,
          whileInView: _whileInView,
          viewport: _viewport,
          transition: _transition,
          ...props
        }: { children?: ReactNode; [key: string]: unknown }) => React.createElement(name, props, children)
        Tag.displayName = `motion.${name}`
        return Tag
      },
    }
  )
  return { motion }
})

import AboutTimeline from '@/components/about/AboutTimeline'
import { TIMELINE_EVENTS } from '@/data/timeline-events'

const EGARA_URL = 'https://www.egarajuga.cat/'

describe('AboutTimeline', () => {
  it('lists the entries in date order, with unique ids', () => {
    const dates = TIMELINE_EVENTS.map((event) => event.date)
    expect(dates).toEqual([...dates].sort())
    expect(new Set(TIMELINE_EVENTS.map((event) => event.id)).size).toBe(TIMELINE_EVENTS.length)
  })

  it.each([
    ['2026-04-24', 'major', 'Darkstonades 2026'],
    ['2026-05-09', 'secondary', 'Jocs de Taula Modernistes'],
    ['2026-09-12', 'major', 'Segon aniversari'],
    ['2026-10-31', 'secondary', 'Especial Castaween'],
    ['2026-11-28', 'major', 'Egara Juga 2026'],
    ['2026-12-19', 'secondary', 'Ugly Sweater Party'],
  ] as const)('has the %s entry (%s, "%s") translated in every locale', (date, type, caName) => {
    const event = TIMELINE_EVENTS.find((e) => e.date === date)!
    expect(event).toMatchObject({ type })
    expect((ca.about_page as Record<string, string>)[event.nameKey]).toBe(caName)
    for (const messages of [ca, es, en]) {
      const page = messages.about_page as Record<string, string>
      expect(page[event.dateKey]).toBeTruthy()
      expect(page[event.nameKey]).toBeTruthy()
      expect(page[event.descriptionKey]).toBeTruthy()
    }
  })

  it('links every Egara Juga edition to the official site in a new tab', () => {
    render(<AboutTimeline />)
    const egara = TIMELINE_EVENTS.filter((event) => ca.about_page[event.nameKey as keyof typeof ca.about_page]?.startsWith('Egara Juga'))
    expect(egara.map((event) => event.date)).toEqual(['2024-11-30', '2025-11-29', '2026-11-28'])
    const links = screen.getAllByRole('link')
    expect(links).toHaveLength(egara.length)
    for (const [i, event] of egara.entries()) {
      const link = links[i]
      expect(link).toHaveAttribute('href', EGARA_URL)
      expect(link).toHaveAttribute('target', '_blank')
      expect(link).toHaveAttribute('rel', 'noopener noreferrer')
      expect(link).toHaveTextContent(event.nameKey)
      expect(within(link).getByText('timeline_new_tab')).toBeInTheDocument()
    }
  })

  it('keeps the other entries as plain text', () => {
    render(<AboutTimeline />)
    const heading = screen.getByRole('heading', { name: 'timeline_name_10' })
    expect(within(heading).queryByRole('link')).toBeNull()
  })
})
