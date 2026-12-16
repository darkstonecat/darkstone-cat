import { describe, it, expect, vi } from 'vitest'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { render, screen, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import ca from '@/messages/ca.json'
import es from '@/messages/es.json'
import en from '@/messages/en.json'

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string, values?: Record<string, string>) =>
    values?.name ? `${key}(${values.name})` : key,
}))
vi.mock('next/image', () => ({
  default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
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
const caPage = ca.about_page as Record<string, string>

describe('AboutTimeline data', () => {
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
    expect(caPage[event.nameKey]).toBe(caName)
    for (const messages of [ca, es, en]) {
      const page = messages.about_page as Record<string, string>
      expect(page[event.dateKey]).toBeTruthy()
      expect(page[event.nameKey]).toBeTruthy()
      expect(page[event.descriptionKey]).toBeTruthy()
    }
  })

  it('gives every entry a poster that exists in public/images/timeline', () => {
    for (const event of TIMELINE_EVENTS) {
      expect(event.image).toMatch(/^\/images\/timeline\/[a-z0-9-]+\.webp$/)
      expect(existsSync(join(process.cwd(), 'public', event.image)), event.image).toBe(true)
    }
  })

  it('links every entry to an Instagram post, and the Egara Juga editions to the official site', () => {
    for (const event of TIMELINE_EVENTS) {
      expect(event.links.instagram).toMatch(/^https:\/\/www\.instagram\.com\/(p|reel)\/[A-Za-z0-9_-]+\/$/)
    }
    const withWeb = TIMELINE_EVENTS.filter((event) => event.links.web)
    expect(withWeb.map((event) => event.date)).toEqual(['2024-11-30', '2025-11-29', '2026-11-28'])
    expect(withWeb.every((event) => event.links.web === EGARA_URL)).toBe(true)
  })

  it('has the poster alt text and link labels in every locale', () => {
    for (const messages of [ca, es, en]) {
      const page = messages.about_page as Record<string, string>
      expect(page.timeline_poster_alt).toContain('{name}')
      expect(page.timeline_web).toBeTruthy()
      expect(page.timeline_new_tab).toBeTruthy()
    }
  })
})

describe('AboutTimeline', () => {
  it('shows each poster with an alt text that names the event', () => {
    render(<AboutTimeline />)
    const images = screen.getAllByRole('img')
    expect(images).toHaveLength(TIMELINE_EVENTS.length)
    TIMELINE_EVENTS.forEach((event, i) => {
      expect(images[i]).toHaveAttribute('src', event.image)
      expect(images[i]).toHaveAttribute('alt', `timeline_poster_alt(${event.nameKey})`)
    })
  })

  it('opens the Instagram post of every entry in a new tab, named after the event', () => {
    render(<AboutTimeline />)
    for (const event of TIMELINE_EVENTS) {
      const link = screen.getAllByRole('link').find((a) => a.getAttribute('href') === event.links.instagram)
      expect(link, event.date).toBeDefined()
      expect(link).toHaveAttribute('target', '_blank')
      expect(link).toHaveAttribute('rel', 'noopener noreferrer')
      expect(link).toHaveTextContent('Instagram')
      expect(link).toHaveTextContent(event.nameKey)
      expect(within(link!).getByText(/timeline_new_tab/)).toBeInTheDocument()
    }
  })

  it('adds the official site button to the Egara Juga editions only', () => {
    render(<AboutTimeline />)
    const webLinks = screen.getAllByRole('link').filter((a) => a.getAttribute('href') === EGARA_URL)
    expect(webLinks).toHaveLength(3)
    for (const link of webLinks) {
      expect(link).toHaveAttribute('target', '_blank')
      expect(link).toHaveAttribute('rel', 'noopener noreferrer')
      expect(link).toHaveTextContent('timeline_web')
    }
  })

  it('keeps the event names as headings or text, not links', () => {
    render(<AboutTimeline />)
    const heading = screen.getByRole('heading', { name: 'timeline_name_10' })
    expect(within(heading).queryByRole('link')).toBeNull()
  })
})
