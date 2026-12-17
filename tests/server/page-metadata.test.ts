import { describe, it, expect, vi } from 'vitest'
import { createTranslator } from 'next-intl'
import ca from '@/messages/ca.json'
import es from '@/messages/es.json'
import en from '@/messages/en.json'
import { SESSIONS, VENUE } from '@/lib/venue'

const MESSAGES = { ca, es, en } as const
type Locale = keyof typeof MESSAGES

vi.mock('server-only', () => ({}))
vi.mock('next-intl/server', () => ({
  getTranslations: async ({ locale, namespace }: { locale: Locale; namespace: string }) =>
    createTranslator({ locale, messages: MESSAGES[locale], namespace: namespace as 'metadata' }),
  setRequestLocale: vi.fn(),
}))
vi.mock('@/lib/bgg', () => ({ fetchBggCollectionCount: vi.fn() }))
vi.mock('@/lib/supabase/member-count', () => ({ fetchActiveMemberCount: vi.fn() }))
vi.mock('@/lib/events/page-data', () => ({ loadEventsPageData: vi.fn() }))

import { generateMetadata as contactMetadata } from '@/app/[locale]/contact/page'
import { generateMetadata as aboutMetadata } from '@/app/[locale]/about/page'
import { generateMetadata as homeMetadata } from '@/app/[locale]/page'
import { generateMetadata as eventsMetadata } from '@/app/[locale]/events/page'
import { generateMetadata as faqMetadata } from '@/app/[locale]/faq/page'

// The layout appends this to every page title (title.template).
const SUFFIX = ' | Darkstone Catalunya'
// Google cuts titles around 60 characters and descriptions around 155-160.
const MAX_TITLE = 62
const MAX_DESCRIPTION = 160

const PAGES = [
  ['/', homeMetadata],
  ['/contact', contactMetadata],
  ['/about', aboutMetadata],
  ['/events', eventsMetadata],
  ['/faq', faqMetadata],
] as const
const LOCALES: Locale[] = ['ca', 'es', 'en']

const cases = PAGES.flatMap(([path, fn]) => LOCALES.map((locale) => [path, locale, fn] as const))

describe('page metadata', () => {
  it.each(cases)('%s (%s) has a title and description that fit in a search result', async (_path, locale, fn) => {
    const meta = await fn({ params: Promise.resolve({ locale }) })
    // The home sets its own full title (it already starts with the name).
    const title = _path === '/' ? (meta.title as string) : `${meta.title as string}${SUFFIX}`
    const description = meta.description as string
    expect(title.length).toBeLessThanOrEqual(MAX_TITLE)
    expect(description.length).toBeGreaterThan(50)
    expect(description.length).toBeLessThanOrEqual(MAX_DESCRIPTION)
    expect(meta.openGraph?.description).toBe(description)
  })

  it.each(LOCALES)('the /contact description (%s) gives the address and the session hours', async (locale) => {
    const meta = await contactMetadata({ params: Promise.resolve({ locale }) })
    const description = meta.description as string
    expect(description).toContain(VENUE.streetAddress)
    for (const session of SESSIONS) {
      expect(description).toContain(session.opens)
      expect(description).toContain(session.closes)
    }
  })

  it.each(LOCALES)('the home (%s) shares its search description and says it is free', async (locale) => {
    const meta = await homeMetadata({ params: Promise.resolve({ locale }) })
    const description = meta.description as string
    expect(meta.openGraph?.description).toBe(description)
    expect(meta.twitter?.description).toBe(description)
    expect(description).toMatch({ ca: /gratis/, es: /gratis/, en: /free/ }[locale])
  })
})
