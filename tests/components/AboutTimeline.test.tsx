import { describe, it, expect, vi, beforeEach } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { render, screen, within, fireEvent, waitFor } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import type { ReactNode } from 'react'
import ca from '@/messages/ca.json'
import es from '@/messages/es.json'
import en from '@/messages/en.json'

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string, values?: Record<string, string>) =>
    values?.name ? `${key}(${values.name})` : key,
}))
const lenis = { scrollTo: vi.fn() }
let reducedMotion = false
vi.mock('@/components/SmoothScroll', () => ({ useLenis: () => lenis }))
vi.mock('@/hooks/usePrefersReducedMotion', () => ({ usePrefersReducedMotion: () => reducedMotion }))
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
const CANAL_TERRASSA_UGLY_SWEATER_URL =
  'https://canalterrassa.cat/lletjos-i-nadalencs-els-jerseis-amb-festa-propia-a-terrassa/'

/** Width and height of a WebP file, read from its header (VP8X, VP8 or VP8L chunk). */
function webpSize(file: string): { width: number; height: number } {
  const b = readFileSync(file)
  const chunk = b.toString('ascii', 12, 16)
  if (chunk === 'VP8X') return { width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3) }
  if (chunk === 'VP8 ') return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff }
  const bits = b.readUInt32LE(21)
  return { width: 1 + (bits & 0x3fff), height: 1 + ((bits >> 14) & 0x3fff) }
}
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

  it('stores the real size of every poster', () => {
    for (const event of TIMELINE_EVENTS) {
      expect(event.imageSize, event.image).toEqual(webpSize(join(process.cwd(), 'public', event.image)))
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

  it('links the 2026 Ugly Sweater Party to its Canal Terrassa article', () => {
    const withPress = TIMELINE_EVENTS.filter((event) => event.links.press)
    expect(withPress.map((event) => [event.date, event.links.press])).toEqual([
      ['2026-12-19', CANAL_TERRASSA_UGLY_SWEATER_URL],
    ])
  })

  it('has the poster alt text and link labels in every locale', () => {
    for (const messages of [ca, es, en]) {
      const page = messages.about_page as Record<string, string>
      expect(page.timeline_poster_alt).toContain('{name}')
      expect(page.timeline_web).toBeTruthy()
      expect(page.timeline_press).toBeTruthy()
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

  it('adds a press button, named after the event, to entries with an article', () => {
    render(<AboutTimeline />)
    const pressLinks = screen.getAllByRole('link').filter((a) => a.getAttribute('href') === CANAL_TERRASSA_UGLY_SWEATER_URL)
    expect(pressLinks).toHaveLength(1)
    expect(pressLinks[0]).toHaveAttribute('target', '_blank')
    expect(pressLinks[0]).toHaveAttribute('rel', 'noopener noreferrer')
    expect(pressLinks[0]).toHaveTextContent('timeline_press')
    expect(pressLinks[0]).toHaveTextContent('timeline_name_16')
  })

  it('draws the big background years without text nodes (decorative, no contrast check)', () => {
    const { container } = render(<AboutTimeline />)
    const decorative = container.querySelectorAll('[data-year]')
    expect(decorative.length).toBeGreaterThan(0)
    decorative.forEach((el) => expect(el.textContent).toBe(''))
  })

  it('reserves the size of every poster before it loads (no layout shift)', () => {
    render(<AboutTimeline />)
    for (const event of TIMELINE_EVENTS) {
      const box = screen.getByAltText(`timeline_poster_alt(${event.nameKey})`).parentElement!
      for (const name of ['--pw', '--ph', '--pw-sm', '--ph-sm']) {
        expect(box.style.getPropertyValue(name), `${event.date} ${name}`).toMatch(/^\d+px$/)
      }
    }
  })

  it('keeps the event names as headings or text, not links', () => {
    render(<AboutTimeline />)
    const heading = screen.getByRole('heading', { name: 'timeline_name_10' })
    expect(within(heading).queryByRole('link')).toBeNull()
  })
})

describe('AboutTimeline focus on scroll', () => {
  beforeEach(() => {
    lenis.scrollTo.mockClear()
    reducedMotion = false
  })

  const cardOf = (nameKey: string) => screen.getByRole('heading', { name: nameKey }).closest('article')!

  it('renders every card whole on the server, before any measure', () => {
    const html = renderToString(<AboutTimeline />)
    expect(html).not.toMatch(/style="[^"]*opacity/)
    expect(html).not.toContain('blur(')
  })

  it('keeps one card in focus and fades the others once the scroll is measured', async () => {
    render(<AboutTimeline />)
    const first = cardOf(TIMELINE_EVENTS[0].nameKey)
    const second = cardOf(TIMELINE_EVENTS[1].nameKey)
    await waitFor(() => expect(second.style.opacity).not.toBe(''))
    expect(first.style.opacity).toBe('1')
    expect(Number(second.style.opacity)).toBeLessThan(1)
    expect(second.style.transform).toMatch(/^scale\(/)
  })

  /** Puts the dot of one entry at the viewport centre (every other element measures 0), then scrolls. */
  function centreEntry(index: number) {
    const card = cardOf(TIMELINE_EVENTS[index].nameKey)
    const dot = card.parentElement!.querySelector('button')!
    const middle = window.innerHeight / 2
    dot.getBoundingClientRect = () => ({ top: middle - 9, bottom: middle + 9, left: 0, right: 18, width: 18, height: 18, x: 0, y: middle - 9, toJSON: () => ({}) })
    fireEvent.scroll(window)
    return { card, dot }
  }

  it('marks a focused major entry in orange', async () => {
    render(<AboutTimeline />)
    const index = TIMELINE_EVENTS.findIndex((e) => e.type === 'major')
    const { card, dot } = centreEntry(index)
    await waitFor(() => expect(card.style.opacity).toBe('1'))
    expect(card.className).toContain('ring-brand-orange-light/55')
    expect(dot.querySelector('span')!.className).toContain('bg-brand-orange-light')
  })

  it('marks a focused secondary entry in the grey of the link buttons', async () => {
    render(<AboutTimeline />)
    const index = TIMELINE_EVENTS.findIndex((e) => e.type === 'secondary')
    const { card, dot } = centreEntry(index)
    await waitFor(() => expect(card.style.opacity).toBe('1'))
    expect(card.className).toContain('ring-stone-white-hover/20')
    expect(card.className).not.toContain('orange')
    expect(dot.querySelector('span')!.className).toContain('bg-stone-white-hover/80')
    expect(dot.querySelector('span')!.className).not.toContain('orange')
  })

  it('does not measure anything while the section is far from the viewport', async () => {
    let report: ((entries: { isIntersecting: boolean }[]) => void) | undefined
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback: typeof report) {
          report = callback
        }
        observe() {}
        disconnect() {}
      }
    )
    try {
      render(<AboutTimeline />)
      const second = cardOf(TIMELINE_EVENTS[1].nameKey)
      fireEvent.scroll(window)
      await new Promise((resolve) => requestAnimationFrame(() => resolve(null)))
      expect(second.style.opacity).toBe('')
      report!([{ isIntersecting: true }])
      await waitFor(() => expect(second.style.opacity).not.toBe(''))
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('only fades, without scale or blur, when the user prefers reduced motion', async () => {
    reducedMotion = true
    render(<AboutTimeline />)
    const second = cardOf(TIMELINE_EVENTS[1].nameKey)
    await waitFor(() => expect(second.style.opacity).not.toBe(''))
    expect(second.style.transform).toBe('')
    expect(second.style.filter).toBe('')
  })

  it('scrolls a card to the centre when its title or poster is clicked', () => {
    render(<AboutTimeline />)
    const event = TIMELINE_EVENTS[4]
    fireEvent.click(within(screen.getByRole('heading', { name: event.nameKey })).getByRole('button'))
    expect(lenis.scrollTo).toHaveBeenCalledTimes(1)
    expect(typeof lenis.scrollTo.mock.calls[0][0]).toBe('number')
    fireEvent.click(screen.getByAltText(`timeline_poster_alt(${event.nameKey})`))
    expect(lenis.scrollTo).toHaveBeenCalledTimes(2)
  })

  it('scrolls a card to the centre when any part of it is clicked', () => {
    render(<AboutTimeline />)
    const event = TIMELINE_EVENTS[6]
    fireEvent.click(screen.getByText(event.descriptionKey))
    expect(lenis.scrollTo).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByText(event.dateKey))
    expect(lenis.scrollTo).toHaveBeenCalledTimes(2)
  })

  it('leaves the scroll alone when a link of the card is clicked', () => {
    render(<AboutTimeline />)
    const event = TIMELINE_EVENTS[6]
    const link = screen.getAllByRole('link').find((a) => a.getAttribute('href') === event.links.instagram)!
    fireEvent.click(link)
    expect(lenis.scrollTo).not.toHaveBeenCalled()
  })

  it('makes the poster part of the card, not a control of its own', () => {
    render(<AboutTimeline />)
    const poster = screen.getByAltText(`timeline_poster_alt(${TIMELINE_EVENTS[0].nameKey})`)
    expect(poster.closest('button')).toBeNull()
  })
})
