import { describe, it, expect } from 'vitest'
import { forEachClientModule, localeRouteEntries, routeOf, sourceFiles } from '../helpers/import-graph'

/**
 * supabase-js is the largest chunk a public page could ship (~73 KB brotli). A visitor
 * must never download it: `useAuthUser` imports it only with a session cookie, and the
 * auth forms import it on submit. A static import from a public route would put it in
 * that route's JS, which Next also prefetches from every page linking to it (with the
 * prerendered /register, the home "Fes-te soci" link pulled it into the home).
 */
const SUPABASE_RUNTIME_IMPORT =
  /^\s*import\s+(?!type\b)[^;]*?from\s+['"](@\/lib\/supabase\/client|@supabase\/[^'"]+)['"]/m

const isPrivate = (route: string) => /^\/(admin|profile|reset-password)(\/|$)/.test(route)
const publicEntries = localeRouteEntries.filter((entry) => !isPrivate(routeOf(entry)))

describe('public route bundles', () => {
  it('covers the public pages', () => {
    const routes = publicEntries.map(routeOf)
    for (const route of ['/', '/about', '/faq', '/register', '/login', '/events', '/ludoteca']) {
      expect(routes).toContain(route)
    }
  })

  it.each(publicEntries)('%s never imports supabase-js statically in client code', (entry) => {
    const offenders: string[] = []
    forEachClientModule(entry, { dynamic: false }, (path) => {
      if (SUPABASE_RUNTIME_IMPORT.test(sourceFiles.get(path)!)) offenders.push(path)
    })
    expect(offenders).toEqual([])
  })
})
