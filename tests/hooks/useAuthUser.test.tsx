import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'

const mockUnsubscribe = vi.fn()
let authChangeCallback: ((event: string, session: any) => void) | null = null
const mockRoleQuery = vi.fn()

vi.mock('@/lib/supabase/client', () => ({
  createClient: vi.fn(() => ({
    auth: {
      onAuthStateChange: vi.fn(
        (cb: (event: string, session: any) => void) => {
          authChangeCallback = cb
          return { data: { subscription: { unsubscribe: mockUnsubscribe } } }
        }
      ),
    },
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          single: mockRoleQuery,
        })),
      })),
    })),
  })),
}))

import { useAuthUser } from '@/hooks/useAuthUser'
import { createClient } from '@/lib/supabase/client'

const setSessionCookie = (session: unknown) => {
  document.cookie = `sb-127-auth-token=${encodeURIComponent(JSON.stringify(session))}`
}

function clearCookies() {
  document.cookie.split(';').forEach((c) => {
    const name = c.split('=')[0].trim()
    if (name) {
      document.cookie = `${name}=;expires=${new Date(0).toUTCString()};path=/`
    }
  })
}

describe('useAuthUser', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    authChangeCallback = null
    mockRoleQuery.mockResolvedValue({ data: { role: 'member' }, error: null })
    clearCookies()
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'http://127.0.0.1:54321'
  })

  it('resolves to null user without session cookie', async () => {
    const { result } = renderHook(() => useAuthUser())
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.user).toBeNull()
    expect(result.current.role).toBeNull()
  })

  it('does not load the Supabase client for a visitor without an auth cookie', async () => {
    document.cookie = 'darkstone_cookie_consent=accepted'
    const { result } = renderHook(() => useAuthUser())
    await waitFor(() => expect(result.current.loading).toBe(false))
    await new Promise((r) => setTimeout(r, 20))
    expect(createClient).not.toHaveBeenCalled()
  })

  it('reads user from plain JSON session cookie', async () => {
    const session = { user: { id: 'u1', email: 'a@b.com' } }
    document.cookie = `sb-127-auth-token=${encodeURIComponent(
      JSON.stringify(session)
    )}`

    const { result } = renderHook(() => useAuthUser())
    await waitFor(() => expect(result.current.user?.id).toBe('u1'))
  })

  it('reads user from base64-encoded cookie', async () => {
    const session = { user: { id: 'u2', email: 'a@b.com' } }
    const b64 = btoa(JSON.stringify(session))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '')
    document.cookie = `sb-127-auth-token=${encodeURIComponent(
      'base64-' + b64
    )}`

    const { result } = renderHook(() => useAuthUser())
    await waitFor(() => expect(result.current.user?.id).toBe('u2'))
  })

  it('handles chunked cookies (.0, .1)', async () => {
    const session = { user: { id: 'u3', email: 'chunked@test.com' } }
    const json = JSON.stringify(session)
    const mid = Math.floor(json.length / 2)
    document.cookie = `sb-127-auth-token.0=${json.slice(0, mid)}`
    document.cookie = `sb-127-auth-token.1=${json.slice(mid)}`

    const { result } = renderHook(() => useAuthUser())
    await waitFor(() => expect(result.current.user?.id).toBe('u3'))
  })

  it('fetches role after reading cookie', async () => {
    const session = { user: { id: 'u4', email: 'a@b.com' } }
    document.cookie = `sb-127-auth-token=${encodeURIComponent(
      JSON.stringify(session)
    )}`
    mockRoleQuery.mockResolvedValue({ data: { role: 'board' }, error: null })

    const { result } = renderHook(() => useAuthUser())
    await waitFor(() => expect(result.current.role).toBe('board'))
  })

  it.each(['board', 'superadmin'])('exposes the %s role', async (role) => {
    const session = { user: { id: 'u5', email: 'a@b.com' } }
    document.cookie = `sb-127-auth-token=${encodeURIComponent(
      JSON.stringify(session)
    )}`
    mockRoleQuery.mockResolvedValue({ data: { role }, error: null })

    const { result } = renderHook(() => useAuthUser())
    await waitFor(() => expect(result.current.role).toBe(role))
  })

  it('maps an unknown role to null', async () => {
    const session = { user: { id: 'u6', email: 'a@b.com' } }
    document.cookie = `sb-127-auth-token=${encodeURIComponent(
      JSON.stringify(session)
    )}`
    mockRoleQuery.mockResolvedValue({ data: { role: 'owner' }, error: null })

    const { result } = renderHook(() => useAuthUser())
    await waitFor(() => expect(mockRoleQuery).toHaveBeenCalled())
    await new Promise((r) => setTimeout(r, 0))
    expect(result.current.user?.id).toBe('u6')
    expect(result.current.role).toBeNull()
  })

  it('handles malformed cookie gracefully', async () => {
    document.cookie = `sb-127-auth-token=${encodeURIComponent('not-json{{{')}`

    const { result } = renderHook(() => useAuthUser())
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.user).toBeNull()
    // The cookie exists, so the client still loads and resolves the session itself.
    await waitFor(() => expect(createClient).toHaveBeenCalled())
  })

  it('updates state on SIGNED_IN auth event', async () => {
    setSessionCookie({ user: { id: 'u4', email: 'old@t.com' } })
    const { result } = renderHook(() => useAuthUser())
    await waitFor(() => expect(result.current.user?.id).toBe('u4'))

    // Simulate sign-in
    await waitFor(() => {
      authChangeCallback?.('SIGNED_IN', {
        user: { id: 'u5', email: 'new@t.com' },
      })
    })

    await waitFor(() => expect(result.current.user?.id).toBe('u5'))
  })

  it('clears state on SIGNED_OUT auth event', async () => {
    const session = { user: { id: 'u6', email: 'a@b.com' } }
    document.cookie = `sb-127-auth-token=${encodeURIComponent(
      JSON.stringify(session)
    )}`

    const { result } = renderHook(() => useAuthUser())
    await waitFor(() => expect(result.current.user?.id).toBe('u6'))

    await waitFor(() => {
      authChangeCallback?.('SIGNED_OUT', null)
    })

    await waitFor(() => expect(result.current.user).toBeNull())
  })

  it('unsubscribes on unmount', async () => {
    setSessionCookie({ user: { id: 'u7', email: 'a@b.com' } })
    const { unmount } = renderHook(() => useAuthUser())
    await waitFor(() => expect(authChangeCallback).not.toBeNull())
    unmount()
    expect(mockUnsubscribe).toHaveBeenCalled()
  })

  it('never subscribes when unmounted before the client loads', async () => {
    setSessionCookie({ user: { id: 'u8', email: 'a@b.com' } })
    const { unmount } = renderHook(() => useAuthUser())
    unmount()
    await new Promise((r) => setTimeout(r, 20))
    expect(authChangeCallback).toBeNull()
  })
})
