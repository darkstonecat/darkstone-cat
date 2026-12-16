import { describe, it, expect } from 'vitest'
import type { BggGame } from '@/lib/bgg'
import { DEFAULT_FILTERS, filterGames, indexCollection, type Filters } from '@/lib/ludoteca-filter'

function game(overrides: Partial<BggGame> & Pick<BggGame, 'id' | 'name'>): BggGame {
  return {
    subtype: 'boardgame',
    year: 2020,
    thumbnail: '',
    image: '',
    minPlayers: 2,
    maxPlayers: 4,
    playingTime: 60,
    minAge: 10,
    rating: 7,
    weight: 2,
    rankTypes: [],
    categories: [],
    mechanics: [],
    expansions: [],
    ...overrides,
  } as BggGame
}

const catan = game({ id: '1', name: 'Catan', originalName: 'Die Siedler', rankTypes: ['strategy', 'family'], categories: ['Economic'], mechanics: ['Trading'], expansions: [{ id: '2', name: 'Seafarers', year: 1997, thumbnail: '' }] })
const seafarers = game({ id: '2', name: 'Seafarers', subtype: 'boardgameexpansion', rankTypes: [] })
const azul = game({ id: '3', name: 'Azul', minPlayers: 2, maxPlayers: 2, playingTime: 30, minAge: 8, weight: 1.6, rankTypes: ['abstracts'], categories: ['Abstract'], mechanics: ['Drafting'] })
const gloom = game({ id: '4', name: 'Gloomhaven', minPlayers: 1, maxPlayers: 4, playingTime: 120, minAge: 14, weight: 3.9, categories: ['Adventure', 'Economic'] })
const index = indexCollection([catan, seafarers, azul, gloom])

const filters = (overrides: Partial<Filters>): Filters => ({ ...DEFAULT_FILTERS, ...overrides })
const names = (f: Filters, search = '') => filterGames(index, search, f, 'name-asc').map((g) => g.name)

describe('indexCollection', () => {
  it('collects the sorted, unique filter options of the collection', () => {
    expect(index.rankTypes).toEqual(['abstracts', 'family', 'strategy'])
    expect(index.categories).toEqual(['Abstract', 'Adventure', 'Economic'])
    expect(index.mechanics).toEqual(['Drafting', 'Trading'])
    expect(index.byId.get('3')).toBe(azul)
  })
})

describe('filterGames', () => {
  it('shows base games only by default, sorted', () => {
    expect(names(DEFAULT_FILTERS)).toEqual(['Azul', 'Catan', 'Gloomhaven'])
  })

  it('searches the name and the original name, ignoring case', () => {
    expect(names(DEFAULT_FILTERS, 'siedl')).toEqual(['Catan'])
    expect(names(DEFAULT_FILTERS, 'AZ')).toEqual(['Azul'])
  })

  it('lets an expansion inherit the rank types of its base game', () => {
    expect(names(filters({ gameType: ['boardgameexpansion'], rankTypes: ['strategy'] }))).toEqual(['Seafarers'])
  })

  it('filters by players, duration, weight and age', () => {
    expect(names(filters({ players: [1] }))).toEqual(['Gloomhaven'])
    expect(names(filters({ duration: ['lt30', '30-60'] }))).toEqual(['Azul', 'Catan'])
    expect(names(filters({ weight: [4] }))).toEqual(['Gloomhaven'])
    expect(names(filters({ age: [8] }))).toEqual(['Azul'])
  })

  it('filters by any of the chosen categories and mechanics', () => {
    expect(names(filters({ categories: ['Economic'] }))).toEqual(['Catan', 'Gloomhaven'])
    expect(names(filters({ mechanics: ['Drafting'] }))).toEqual(['Azul'])
  })
})
