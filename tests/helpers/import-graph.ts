import { readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, normalize } from 'node:path'

/**
 * A light import graph of `src/` for guard tests: which modules end up in the
 * browser from a route, and what they import. Server modules are walked (they
 * import Client Components), but only modules at or below a `"use client"`
 * boundary count as client code.
 */
const SRC = 'src'

export const sourceFiles = new Map<string, string>()
;(function walk(dir: string) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) walk(path)
    else if (/\.(ts|tsx)$/.test(name)) sourceFiles.set(path, readFileSync(path, 'utf8'))
  }
})(SRC)

function resolve(spec: string, from: string): string | null {
  let base: string
  if (spec.startsWith('@/')) base = join(SRC, spec.slice(2))
  else if (spec.startsWith('.')) base = normalize(join(dirname(from), spec))
  else return null
  for (const c of [`${base}.tsx`, `${base}.ts`, join(base, 'index.tsx'), join(base, 'index.ts')]) {
    if (sourceFiles.has(c)) return c
  }
  return null
}

const STATIC_IMPORT = /(?:import|export)\s[^'"]*?from\s+['"]([^'"]+)['"]/g
const DYNAMIC_IMPORT = /import\(\s*['"]([^'"]+)['"]/g

/** Raw import specifiers of a module (static only, or static plus `import()`). */
export function importSpecifiers(path: string, { dynamic }: { dynamic: boolean }): string[] {
  const source = sourceFiles.get(path)!
  const found = [...source.matchAll(STATIC_IMPORT)].map((m) => m[1])
  if (dynamic) found.push(...[...source.matchAll(DYNAMIC_IMPORT)].map((m) => m[1]))
  return found
}

const directive = (name: string) => new RegExp(`^\\s*(\\/\\/.*\\n\\s*)*['"]${name}['"]`)
const isClientBoundary = (path: string) => directive('use client').test(sourceFiles.get(path)!)
/** A `"use server"` module reaches the browser only as action references, never its imports. */
const isServerActions = (path: string) => directive('use server').test(sourceFiles.get(path)!)

/** Calls `visit` for every client module reachable from `entry`. */
export function forEachClientModule(
  entry: string,
  { dynamic }: { dynamic: boolean },
  visit: (path: string) => void
): void {
  const seen = new Set<string>()
  const walk = (path: string, client: boolean) => {
    const key = `${path}:${client}`
    if (seen.has(key)) return
    seen.add(key)
    if (client && isServerActions(path)) return
    const inClient = client || isClientBoundary(path)
    if (inClient) visit(path)
    for (const spec of importSpecifiers(path, { dynamic })) {
      const dep = resolve(spec, path)
      if (dep) walk(dep, inClient)
    }
  }
  walk(entry, false)
}

/** page / layout / error / not-found files under `src/app/[locale]`. */
export const localeRouteEntries = [...sourceFiles.keys()].filter(
  (p) => p.startsWith(join(SRC, 'app', '[locale]')) && /\/(page|layout|error|not-found)\.tsx$/.test(p)
)

/** `src/app/[locale]/faq/page.tsx` → `/faq`. */
export const routeOf = (entry: string) =>
  '/' + dirname(entry).split(join('app', '[locale]'))[1].replace(/^\//, '')
