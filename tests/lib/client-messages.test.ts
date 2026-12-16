import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, normalize } from 'node:path'
import ca from '@/messages/ca.json'
import {
  ROUTE_NAMESPACES,
  SERVER_ONLY_NAMESPACES,
  clientMessages,
  routeNamespacesFor,
} from '@/i18n/client-messages'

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

const SRC = 'src'
const files = new Map<string, string>()
;(function walk(dir: string) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) walk(path)
    else if (/\.(ts|tsx)$/.test(name)) files.set(path, readFileSync(path, 'utf8'))
  }
})(SRC)

function resolve(spec: string, from: string): string | null {
  let base: string
  if (spec.startsWith('@/')) base = join(SRC, spec.slice(2))
  else if (spec.startsWith('.')) base = normalize(join(dirname(from), spec))
  else return null
  for (const c of [`${base}.tsx`, `${base}.ts`, join(base, 'index.tsx'), join(base, 'index.ts')]) {
    if (files.has(c)) return c
  }
  return null
}

const IMPORT = /(?:import|export)\s[^'"]*?from\s+['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]/g
const imports = (path: string) =>
  [...files.get(path)!.matchAll(IMPORT)]
    .map((m) => resolve(m[1] ?? m[2], path))
    .filter((p): p is string => p !== null)
const isClient = (path: string) => /^\s*(\/\/.*\n\s*)*['"]use client['"]/.test(files.get(path)!)
const NAMESPACE = /useTranslations\(\s*['"]([a-zA-Z_]+)/g

/** Namespaces used by Client Components reachable from `entry` (server modules are walked, not counted). */
function clientNamespaces(entry: string): Map<string, string> {
  const used = new Map<string, string>()
  const seen = new Set<string>()
  const visit = (path: string, client: boolean) => {
    const key = `${path}:${client}`
    if (seen.has(key)) return
    seen.add(key)
    const inClient = client || isClient(path)
    if (inClient) for (const m of files.get(path)!.matchAll(NAMESPACE)) used.set(m[1], path)
    for (const dep of imports(path)) visit(dep, inClient)
  }
  visit(entry, false)
  return used
}

const routeEntries = [...files.keys()].filter(
  (p) => p.startsWith(join(SRC, 'app', '[locale]')) && /\/(page|layout|error|not-found)\.tsx$/.test(p)
)

describe('client message scoping', () => {
  it('finds the route files', () => {
    expect(routeEntries.length).toBeGreaterThan(20)
  })

  it.each(routeEntries)('%s only uses namespaces its route sends to the client', (entry) => {
    const route = '/' + dirname(entry).split(join('app', '[locale]'))[1].replace(/^\//, '')
    const available = new Set<string>(routeNamespacesFor(route))
    const missing = [...clientNamespaces(entry)]
      .filter(([ns]) => (ROUTE_NAMESPACES as readonly string[]).includes(ns) || (SERVER_ONLY_NAMESPACES as readonly string[]).includes(ns))
      .filter(([ns]) => !available.has(ns))
      .map(([ns, file]) => `${ns} (${file})`)
    expect(missing).toEqual([])
  })
})
