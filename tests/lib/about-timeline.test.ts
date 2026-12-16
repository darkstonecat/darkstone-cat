import { describe, it, expect } from 'vitest'
import {
  TIMELINE_PX_PER_DAY,
  computeFocus,
  focusVisual,
  layoutTimeline,
  posterBox,
  type FocusInput,
} from '@/lib/about/timeline'
import { TIMELINE_EVENTS } from '@/data/timeline-events'

const yOf = (layout: ReturnType<typeof layoutTimeline>, date: string) =>
  layout.items[TIMELINE_EVENTS.findIndex((e) => e.date === date)].y

describe('layoutTimeline', () => {
  const layout = layoutTimeline(TIMELINE_EVENTS)

  it('places the entries on a constant scale of 2 px per day', () => {
    expect(TIMELINE_PX_PER_DAY).toBe(2)
    // 2025-09-13 → 2025-10-04: 21 days. 2025-10-04 → 2026-10-04 would be 365 days.
    expect(yOf(layout, '2025-10-04') - yOf(layout, '2025-09-13')).toBe(42)
    expect(yOf(layout, '2026-09-12') - yOf(layout, '2025-09-13')).toBe(364 * 2)
  })

  it('marks the first year at the start and every later year on 1 January', () => {
    expect(layout.years.map((y) => y.year)).toEqual([2024, 2025, 2026])
    expect(layout.years[0].y).toBeLessThan(layout.items[0].y)
    // 2025-01-01 → 2025-04-05: 94 days.
    expect(yOf(layout, '2025-04-05') - layout.years[1].y).toBe(94 * 2)
    expect(yOf(layout, '2026-02-28') - layout.years[2].y).toBe(58 * 2)
  })

  it('ticks every month that is not a year start', () => {
    expect(layout.months.length).toBeGreaterThan(20)
    const yearYs = new Set(layout.years.map((y) => y.y))
    expect(layout.months.some((m) => yearYs.has(m.y))).toBe(false)
  })

  it('puts entries that are close in time on opposite sides', () => {
    const sideOf = (date: string) => layout.items[TIMELINE_EVENTS.findIndex((e) => e.date === date)].side
    for (const [a, b] of [
      ['2025-09-13', '2025-10-04'],
      ['2025-11-29', '2025-12-20'],
      ['2026-04-24', '2026-05-09'],
      ['2026-11-28', '2026-12-19'],
    ]) {
      expect(sideOf(a), `${a} / ${b}`).not.toBe(sideOf(b))
    }
  })

  it('is tall enough for the last card', () => {
    const last = layout.items[layout.items.length - 1]
    expect(layout.height).toBeGreaterThan(last.y + 100)
  })
})

const card = (anchor: number, side: 'left' | 'right', height = 180): FocusInput => ({
  anchor,
  top: anchor - 24,
  bottom: anchor - 24 + height,
  side,
})

describe('computeFocus', () => {
  const opts = { zone: 56, range: 300 }

  it('focuses two close entries on opposite sides together', () => {
    const states = computeFocus([card(380, 'right'), card(420, 'left'), card(900, 'right')], 400, opts)
    expect(states.map((s) => s.focus)).toEqual([true, true, false])
  })

  it('focuses only the nearest entry of a side when two of that side are in the zone', () => {
    const states = computeFocus([card(360, 'right'), card(410, 'right')], 400, opts)
    expect(states.map((s) => s.focus)).toEqual([false, true])
  })

  it('focuses the nearest entry when none is inside the zone', () => {
    const states = computeFocus([card(100, 'left'), card(600, 'right')], 400, opts)
    expect(states.map((s) => s.focus)).toEqual([false, true])
  })

  it('marks a card under a focused one on the same side as covered, never one on the other side', () => {
    const states = computeFocus([card(300, 'right'), card(400, 'right'), card(330, 'left')], 400, opts)
    expect(states[1].focus).toBe(true)
    expect(states[0].covered).toBe(true)
    expect(states[2].covered).toBe(false)
  })

  it('measures the distance from the edge of the zone, up to 1', () => {
    const states = computeFocus([card(430, 'left'), card(606, 'right'), card(2000, 'left')], 400, opts)
    expect(states[0].distance).toBe(0)
    expect(states[1].distance).toBeCloseTo(0.5)
    expect(states[2].distance).toBe(1)
  })
})

describe('focusVisual', () => {
  const at = (distance: number, covered = false) => focusVisual({ focus: false, covered, distance }, false)

  it('shows the focused card whole and on top', () => {
    expect(focusVisual({ focus: true, covered: false, distance: 0 }, false)).toEqual({
      focus: true,
      opacity: 1,
      scale: 1,
      blur: 0,
      zIndex: 30,
    })
  })

  it('fades the others with the distance, down to a floor', () => {
    expect(at(0).opacity).toBeGreaterThan(at(1).opacity)
    expect(at(1).opacity).toBe(0.12)
    expect(at(0).zIndex).toBeGreaterThan(at(1).zIndex)
  })

  it('shrinks the others from 0.92 at the edge of the zone to a floor of 0.72, faster near the zone', () => {
    expect(at(0).scale).toBe(0.92)
    expect(at(1).scale).toBe(0.72)
    expect(at(0.5).scale).toBe(0.77)
    const steps = [0, 0.25, 0.5, 0.75, 1].map((d) => at(d).scale)
    steps.slice(1).forEach((scale, i) => expect(scale).toBeLessThan(steps[i]))
    // Ease-out: the first half of the way takes more than half of the shrink.
    expect(at(0).scale - at(0.5).scale).toBeGreaterThan(at(0.5).scale - at(1).scale)
  })

  it('keeps the cards that are only far away sharp', () => {
    expect(at(0.5).blur).toBe(0)
    expect(at(1).blur).toBe(0)
  })

  it('keeps a covered card faint and slightly blurred', () => {
    const covered = at(0, true)
    expect(covered.opacity).toBeLessThanOrEqual(0.22)
    expect(covered.blur).toBe(1.5)
  })

  it('drops scale and blur when the user prefers reduced motion', () => {
    const v = focusVisual({ focus: false, covered: true, distance: 0.8 }, true)
    expect(v.scale).toBe(1)
    expect(v.blur).toBe(0)
    expect(v.opacity).toBeLessThan(1)
  })
})

describe('posterBox', () => {
  it('fits a poster in its box keeping its shape', () => {
    expect(posterBox({ width: 452, height: 640 }, { width: 140, height: 168 })).toEqual({ width: 119, height: 168 })
    expect(posterBox({ width: 640, height: 474 }, { width: 140, height: 168 })).toEqual({ width: 140, height: 104 })
    expect(posterBox({ width: 627, height: 627 }, { width: 92, height: 104 })).toEqual({ width: 92, height: 92 })
  })

  it('never enlarges a poster smaller than its box', () => {
    expect(posterBox({ width: 60, height: 80 }, { width: 140, height: 168 })).toEqual({ width: 60, height: 80 })
  })
})
