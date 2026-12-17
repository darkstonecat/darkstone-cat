import { describe, it, expect, vi } from 'vitest'
import { Suspense, isValidElement, type ReactElement, type ReactNode } from 'react'

const mocks = vi.hoisted(() => ({
  loadEventsPageData: vi.fn(() => new Promise<never>(() => {})),
}))

vi.mock('server-only', () => ({}))
vi.mock('@/lib/events/page-data', () => ({ loadEventsPageData: mocks.loadEventsPageData }))
vi.mock('next-intl/server', () => ({ getTranslations: vi.fn().mockResolvedValue((k: string) => k) }))
const connection = vi.hoisted(() => vi.fn().mockResolvedValue(undefined))
vi.mock('next/server', () => ({ connection }))
vi.mock('@/lib/seo', () => ({
  getAlternates: vi.fn(() => ({ canonical: 'x' })),
  getOgImageUrl: vi.fn(() => 'x'),
  getBreadcrumbJsonLd: vi.fn(() => ({})),
  getWebPageJsonLd: vi.fn(() => ({})),
  serializeJsonLd: (data: unknown) => JSON.stringify(data),
}))

import EventsPage from '@/app/[locale]/events/page'
import EventsHeader from '@/components/events/EventsHeader'
import HowItWorks from '@/components/events/HowItWorks'
import { EventsBanners, EventsMain, EventsSidebarCalendar } from '@/components/events/EventsContent'
import { CalendarSkeleton, TimelineSkeleton } from '@/components/events/EventsSkeletons'
import { currentYearMonth, formatMonthKey } from '@/lib/events/month-grid'

function findAll(node: ReactNode, match: (el: ReactElement) => boolean, out: ReactElement[] = []): ReactElement[] {
  if (Array.isArray(node)) {
    for (const child of node) findAll(child, match, out)
    return out
  }
  if (!isValidElement(node)) return out
  if (match(node)) out.push(node)
  const props = node.props as Record<string, unknown>
  findAll(props.children as ReactNode, match, out)
  // EventsHeader takes the banner boundary as a prop.
  if (isValidElement(props.banners)) findAll(props.banners as ReactNode, match, out)
  return out
}

describe('events page', () => {
  it('stays dynamic: waits for a request so "today" is never prerendered', async () => {
    await EventsPage({ params: Promise.resolve({ locale: 'ca' }) })
    expect(connection).toHaveBeenCalled()
  })

  it('renders the static parts without waiting for Ludoya and streams the rest', async () => {
    // The data never resolves: a page that awaited it would never return.
    const page = await EventsPage({ params: Promise.resolve({ locale: 'es' }) })

    expect(mocks.loadEventsPageData).toHaveBeenCalledTimes(1)
    expect(mocks.loadEventsPageData).toHaveBeenCalledWith('es', expect.any(Date))
    expect(findAll(page, (el) => el.type === EventsHeader)).toHaveLength(1)
    expect(findAll(page, (el) => el.type === HowItWorks)).toHaveLength(1)

    const boundaries = findAll(page, (el) => el.type === Suspense).map((el) => {
      const props = el.props as { fallback: ReactElement | null; children: ReactElement }
      return [props.children.type, props.fallback?.type ?? null, props.children.props] as const
    })
    expect(boundaries.map(([child, fallback]) => [child, fallback])).toEqual([
      // No placeholder: specials are rare, and a box that vanished (or grew to
      // 2-3 banners) moved the whole page down or up when Ludoya answered (CLS).
      [EventsBanners, null],
      [EventsSidebarCalendar, CalendarSkeleton],
      [EventsMain, TimelineSkeleton],
    ])
    // The calendar skeleton is the real grid of the current month, built without Ludoya.
    const calendarBoundary = findAll(page, (el) => el.type === Suspense && (el.props as { fallback: ReactElement | null }).fallback?.type === CalendarSkeleton)[0]
    const { month } = ((calendarBoundary.props as { fallback: ReactElement }).fallback.props as { month: { monthKey: string; weeks: unknown[] } })
    expect(month.monthKey).toBe(formatMonthKey(currentYearMonth(new Date())))
    expect(month.weeks.length).toBeGreaterThanOrEqual(4)
    // All three share the one data promise.
    const data = (boundaries[0][2] as { data: unknown }).data
    expect(data).toBeInstanceOf(Promise)
    for (const [, , props] of boundaries) expect((props as { data: unknown }).data).toBe(data)
  })
})
