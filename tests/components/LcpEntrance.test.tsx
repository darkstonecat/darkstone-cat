import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

vi.mock('next-intl', () => ({
  useTranslations: vi.fn(() => Object.assign((key: string) => key, { rich: (key: string) => key })),
}))
vi.mock('@/i18n/routing', () => ({ Link: ({ children, href }: { children: React.ReactNode; href: string }) => <a href={href}>{children}</a> }))
vi.mock('next/image', () => ({
  default: (props: Record<string, unknown>) => {
    const { fill, priority, fetchPriority, quality, sizes, ...rest } = props
    return <img alt="" {...rest} />
  },
}))

vi.stubGlobal('IntersectionObserver', class {
  observe() {}
  unobserve() {}
  disconnect() {}
})

import LoginSignupCard from '@/components/auth/LoginSignupCard'
import LegalPageContent from '@/components/legal/LegalPageContent'

// Elements near the top of the first screen can be the LCP: they must paint
// from the server HTML, without waiting for JavaScript.
describe('content that can be the LCP', () => {
  it('loads the login sign-up card photo eagerly (it reaches the first screen on phones)', () => {
    render(<LoginSignupCard />)
    expect(screen.getByRole('img', { name: 'login_cta_image_alt' })).toHaveAttribute('loading', 'eager')
  })

  it('renders the legal sections visible before hydration (no opacity 0 entrance)', () => {
    const { container } = render(
      <LegalPageContent namespace="cookie_policy" titleKey="title" sections={[{ titleKey: 's1', paragraphs: ['p1', 'p2'] }]} />
    )
    const animated = [...container.querySelectorAll('section h2, section p')]
    expect(animated.length).toBeGreaterThan(0)
    for (const el of animated) expect((el as HTMLElement).style.opacity).not.toBe('0')
  })
})
