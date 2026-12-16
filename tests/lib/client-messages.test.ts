import { describe, it, expect } from 'vitest'
import ca from '@/messages/ca.json'
import {
  ROUTE_NAMESPACES,
  SERVER_ONLY_NAMESPACES,
  clientMessages,
  routeNamespacesFor,
} from '@/i18n/client-messages'
import { forEachClientModule, localeRouteEntries, routeOf, sourceFiles } from '../helpers/import-graph'

describe('clientMessages', () => {
  it('drops route-scoped and server-only namespaces by default', () => {
    const picked = clientMessages(ca)
    for (const ns of [...ROUTE_NAMESPACES, ...SERVER_ONLY_NAMESPACES]) {
      expect(picked, ns).not.toHaveProperty(ns)
    }
    expect(picked).toHaveProperty('nav')
    expect(picked).toHaveProperty('auth')
    expect(picked).toHaveProperty('conduct')
  })

  it('adds the requested route namespaces and never the server-only ones', () => {
    const picked = clientMessages(ca, ['admin', 'event_images'])
    expect(picked).toHaveProperty('admin')
    expect(picked).toHaveProperty('event_images')
    expect(picked).not.toHaveProperty('profile')
    expect(picked).not.toHaveProperty('metadata')
  })

  it('keeps the public payload well under the full message file', () => {
    const full = JSON.stringify(ca).length
    expect(JSON.stringify(clientMessages(ca)).length).toBeLessThan(full * 0.6)
  })
})

// ── Guard: every Client Component reachable from a route gets its namespaces ──

const NAMESPACE = /useTranslations\(\s*['"]([a-zA-Z_]+)/g

/** Namespaces used by Client Components reachable from `entry` (`import()` included: it runs on the client). */
function clientNamespaces(entry: string): Map<string, string> {
  const used = new Map<string, string>()
  forEachClientModule(entry, { dynamic: true }, (path) => {
    for (const m of sourceFiles.get(path)!.matchAll(NAMESPACE)) used.set(m[1], path)
  })
  return used
}

describe('client message scoping', () => {
  it('finds the route files', () => {
    expect(localeRouteEntries.length).toBeGreaterThan(20)
  })

  it.each(localeRouteEntries)('%s only uses namespaces its route sends to the client', (entry) => {
    const route = routeOf(entry)
    const available = new Set<string>(routeNamespacesFor(route))
    const missing = [...clientNamespaces(entry)]
      .filter(([ns]) => (ROUTE_NAMESPACES as readonly string[]).includes(ns) || (SERVER_ONLY_NAMESPACES as readonly string[]).includes(ns))
      .filter(([ns]) => !available.has(ns))
      .map(([ns, file]) => `${ns} (${file})`)
    expect(missing).toEqual([])
  })
})
