import { NextResponse } from 'next/server'
import { authOptions } from '@/lib/auth'
import { worldSessionCookie } from '@/lib/auth/little-world'
import { preflight, worldRoute } from '@/lib/http/world'

export const OPTIONS = preflight
export const POST = worldRoute(async ({ user, listId }) => {
  const response = NextResponse.json({ data: { path: `/lists/${listId}` } })
  response.headers.append('Set-Cookie', await worldSessionCookie(user.id, authOptions.secret!))
  return response
})
