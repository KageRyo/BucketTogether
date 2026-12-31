import { encode } from 'next-auth/jwt'
import { randomUUID } from 'node:crypto'
import { DataError, type AppUser, type DataRepository } from '@/lib/data'
import { UnauthorizedError } from '@/lib/http/errors'
import { enforceRateLimit } from '@/lib/http/security'

export interface WorldMember {
  user: AppUser
  listId: string
}

/** The one website allowed to hand over its signed-in members. */
export function worldOrigin(): string | undefined {
  return process.env.LITTLE_WORLD_URL ? new URL(process.env.LITTLE_WORLD_URL).origin : undefined
}

async function ask(path: string, authorization: string, init?: RequestInit): Promise<unknown> {
  const response = await fetch(new URL(path, process.env.LITTLE_WORLD_SUPABASE_URL), {
    ...init,
    headers: {
      apikey: process.env.LITTLE_WORLD_SUPABASE_KEY!,
      authorization,
      'content-type': 'application/json',
    },
    cache: 'no-store',
    signal: AbortSignal.timeout(8000),
  })
  if (response.status === 401 || response.status === 403)
    throw new UnauthorizedError('小屋的登入已過期')
  if (!response.ok) throw new Error('Our Little World is unavailable')
  return response.json()
}

/**
 * Checks a request from Our Little World. Its own database says who the token
 * belongs to and which pair they are in; nothing in the request body is trusted.
 */
export async function requireWorldMember(
  request: Request,
  repository: DataRepository,
): Promise<WorldMember> {
  if (!worldOrigin() || request.headers.get('origin') !== worldOrigin())
    throw new DataError('FORBIDDEN', '請從小屋重新操作')
  const authorization = request.headers.get('authorization') ?? ''
  if (!/^Bearer [\w.-]+$/.test(authorization)) throw new UnauthorizedError('請先登入小屋')
  // Vercel overwrites x-real-ip, so a caller cannot choose it.
  const client =
    process.env.VERCEL === '1' ? request.headers.get('x-real-ip') || 'unknown' : 'local'
  await enforceRateLimit(repository, `world:${client}`, 120)
  const [person, home] = (await Promise.all([
    ask('/auth/v1/user', authorization),
    ask('/rest/v1/rpc/my_world', authorization, { method: 'POST', body: '{}' }),
  ])) as [
    { id: string },
    { world: string; slot: number; members: { slot: number; name: string }[] } | null,
  ]
  if (!home) throw new DataError('FORBIDDEN', '先在小屋裡開一間房間')
  const user = await repository.resolveOAuthUser({
    provider: 'world',
    providerAccountId: person.id,
    displayName: home.members.find((m) => m.slot === home.slot)?.name || '使用者',
  })
  return { user, listId: await repository.openWorldList(user.id, home.world) }
}

/** The same cookie next-auth sets after its own sign-in. */
export async function worldSessionCookie(userId: string, secret: string): Promise<string> {
  const secure = process.env.NEXTAUTH_URL?.startsWith('https://') ?? false
  const maxAge = 30 * 86400
  const token = await encode({ token: { userId, sessionId: randomUUID() }, secret, maxAge })
  return `${secure ? '__Secure-' : ''}next-auth.session-token=${token}; Path=/; Max-Age=${maxAge}; HttpOnly; SameSite=Lax${secure ? '; Secure' : ''}`
}
