import { describe, it, expect, vi } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { BggCollectionResult, BggGame } from '@/lib/bgg'

vi.mock('next-intl', () => ({
  useTranslations: vi.fn(() => (key: string) => key),
}))
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams() }))
vi.mock('next/dynamic', () => ({ default: () => () => null }))
vi.mock('next/image', () => ({
  default: (props: Record<string, unknown>) => {
    const { fill, priority, fetchPriority, quality, sizes, ...rest } = props
    return <img alt="" data-fill={fill} data-priority={priority} {...rest} />
  },
}))

import LudotecaClient from '@/components/ludoteca/LudotecaClient'

function game(id: string, name: string, categories: string[] = []): BggGame {
  return {
    id, name, subtype: 'boardgame', year: 2020, thumbnail: '', image: '', minPlayers: 2, maxPlayers: 4,
    playingTime: 60, rating: 7, weight: 2, minAge: 10, categories, mechanics: [], rankTypes: [], expansions: [],
  }
}

const collection: BggCollectionResult = {
  games: [game('1', 'Catan', ['Economic']), game('2', 'Azul')],
  baseCount: 2,
  totalWithExpansions: 2,
  fetchedAt: 'x',
}

function deferred() {
  let resolve!: (value: BggCollectionResult) => void
  const promise = new Promise<BggCollectionResult>((r) => (resolve = r))
  return { promise, resolve }
}

describe('LudotecaClient while BGG loads', () => {
  it('shows the static filters and the toolbar at once, and skeleton cards instead of games', async () => {
    const { promise } = deferred()
    await act(async () => {
      render(<LudotecaClient collection={promise} />)
    })

    expect(screen.getAllByLabelText('filter_search')[0]).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'filter_type_base' })[0]).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'view_grid' })[0]).toBeInTheDocument()
    // The data-driven filters keep their place with their real titles.
    expect(screen.getByText('filter_categories_title')).toBeInTheDocument()
    expect(screen.getByText('loading_games')).toBeInTheDocument()
    expect(screen.queryByText('Catan')).toBeNull()
  })

  it('fills the grid and the data filters when the collection arrives', async () => {
    const { promise, resolve } = deferred()
    await act(async () => {
      render(<LudotecaClient collection={promise} />)
    })
    await act(async () => resolve(collection))

    expect(await screen.findByText('Catan')).toBeInTheDocument()
    expect(screen.getByText('Azul')).toBeInTheDocument()
    expect(screen.queryByText('loading_games')).toBeNull()
    // The data filters replace their placeholders with the real selects.
    expect(screen.getAllByText('filter_select_placeholder').length).toBeGreaterThan(0)
  })

  it('keeps the search typed while loading (same field, focus kept) and applies it on arrival', async () => {
    const user = userEvent.setup()
    const { promise, resolve } = deferred()
    await act(async () => {
      render(<LudotecaClient collection={promise} />)
    })
    const search = screen.getAllByLabelText('filter_search')[0]
    await user.type(search, 'cat')
    await act(async () => resolve(collection))

    expect(screen.getAllByLabelText('filter_search')[0]).toBe(search)
    expect(search).toHaveFocus()
    expect(search).toHaveValue('cat')
    expect(await screen.findByText('Catan')).toBeInTheDocument()
    expect(screen.queryByText('Azul')).toBeNull()
  })

  it('shows the error message in the results column when BGG failed', async () => {
    await act(async () => {
      render(<LudotecaClient collection={Promise.resolve({ ...collection, games: [], error: 'timeout' })} />)
    })

    expect(await screen.findByText('error_loading')).toBeInTheDocument()
  })
})
