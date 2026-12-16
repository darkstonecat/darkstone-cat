import { describe, it, expect, vi } from 'vitest'
import { Suspense, isValidElement, type ReactElement, type ReactNode } from 'react'

const mocks = vi.hoisted(() => ({
  fetchBggCollection: vi.fn(() => new Promise<never>(() => {})),
}))

vi.mock('server-only', () => ({}))
vi.mock('@/lib/bgg', () => ({ fetchBggCollection: mocks.fetchBggCollection }))
vi.mock('next-intl/server', () => ({
  getTranslations: vi.fn().mockResolvedValue((k: string, v?: Record<string, unknown>) => (v ? `${k}:${JSON.stringify(v)}` : k)),
}))
const connection = vi.hoisted(() => vi.fn().mockResolvedValue(undefined))
vi.mock('next/server', () => ({ connection }))
vi.mock('@/lib/seo', () => ({
  getAlternates: vi.fn(() => ({ canonical: 'x' })),
  getOgImageUrl: vi.fn(() => 'x'),
  getBreadcrumbJsonLd: vi.fn(() => ({})),
  getWebPageJsonLd: vi.fn(() => ({})),
  serializeJsonLd: (data: unknown) => JSON.stringify(data),
}))

import LudotecaPage from '@/app/[locale]/ludoteca/page'
import LudotecaHero from '@/components/ludoteca/LudotecaHero'
import LudotecaClient from '@/components/ludoteca/LudotecaClient'
import { LudotecaCount, LudotecaJsonLd } from '@/components/ludoteca/LudotecaContent'
import { CountSkeleton } from '@/components/ludoteca/LudotecaSkeletons'

function findAll(node: ReactNode, match: (el: ReactElement) => boolean, out: ReactElement[] = []): ReactElement[] {
  if (Array.isArray(node)) {
    for (const child of node) findAll(child, match, out)
    return out
  }
  if (!isValidElement(node)) return out
  if (match(node)) out.push(node)
  const props = node.props as Record<string, unknown>
  findAll(props.children as ReactNode, match, out)
  // LudotecaHero takes the count boundary as a prop.
  if (isValidElement(props.count)) findAll(props.count as ReactNode, match, out)
  return out
}

describe('ludoteca page', () => {
  it('stays dynamic: waits for a request (LudotecaClient reads the query string)', async () => {
    await LudotecaPage({ params: Promise.resolve({ locale: 'ca' }) })
    expect(connection).toHaveBeenCalled()
  })

  it('renders without waiting for BGG and hands the one collection promise to every part', async () => {
    // The collection never resolves: a page that awaited it would never return.
    const page = await LudotecaPage({ params: Promise.resolve({ locale: 'es' }) })

    expect(mocks.fetchBggCollection).toHaveBeenCalledTimes(1)
    expect(findAll(page, (el) => el.type === LudotecaHero)).toHaveLength(1)

    const boundaries = findAll(page, (el) => el.type === Suspense).map((el) => {
      const props = el.props as { fallback: ReactElement | null; children: ReactElement }
      return [props.children.type, props.fallback?.type ?? null, props.children.props] as const
    })
    expect(boundaries.map(([child, fallback]) => [child, fallback])).toEqual([
      [LudotecaCount, CountSkeleton],
      [LudotecaJsonLd, null],
    ])
    // The client gets the promise itself (not awaited): filters and toolbar render at once.
    const [client] = findAll(page, (el) => el.type === LudotecaClient)
    const data = (client.props as { collection: unknown }).collection
    expect(data).toBeInstanceOf(Promise)
    for (const [, , props] of boundaries) expect((props as { data: unknown }).data).toBe(data)
  })
})

describe('ludoteca streamed parts', () => {
  const game = (id: string, subtype: 'boardgame' | 'boardgameexpansion') => ({ id, subtype, name: `Game ${id}` })
  const collection = {
    games: [game('1', 'boardgame'), game('2', 'boardgameexpansion'), game('3', 'boardgame')],
    baseCount: 2,
    totalWithExpansions: 3,
    fetchedAt: 'x',
  }

  it('LudotecaCount formats the counts of the collection', async () => {
    const text = await LudotecaCount({ data: Promise.resolve(collection as never), locale: 'ca' })
    expect(text).toBe('hero_count:{"base":2,"total":3}')
  })

  it('LudotecaJsonLd lists only base games in the ItemList JSON-LD', async () => {
    const out = (await LudotecaJsonLd({ data: Promise.resolve(collection as never), listName: 'Ludoteca' })) as ReactElement
    const [script] = findAll(out, (el) => el.type === 'script')
    const json = JSON.parse((script.props as { dangerouslySetInnerHTML: { __html: string } }).dangerouslySetInnerHTML.__html)
    expect(json).toMatchObject({ '@type': 'ItemList', name: 'Ludoteca', numberOfItems: 2 })
    expect(json.itemListElement.map((i: { name: string }) => i.name)).toEqual(['Game 1', 'Game 3'])
  })
})
