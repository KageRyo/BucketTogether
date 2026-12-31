import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

const origin = 'https://world.example.com'
const world = '30000000-0000-4000-8000-000000000001'
const people: Record<string, { id: string; home: object | null }> = {
  one: { id: 'a', home: { world, slot: 1, members: [{ slot: 1, name: '甲' }] } },
  two: { id: 'b', home: { world, slot: 2, members: [{ slot: 2, name: '乙' }] } },
  homeless: { id: 'c', home: null },
}
let directory: string
beforeEach(async () => {
  directory = await mkdtemp(path.join(tmpdir(), 'bucket-world-'))
  vi.resetModules()
  vi.stubEnv('DATA_BACKEND', 'local')
  vi.stubEnv('LOCAL_DATA_FILE', path.join(directory, 'data.json'))
  vi.stubEnv('LITTLE_WORLD_URL', origin + '/')
  vi.stubEnv('LITTLE_WORLD_SUPABASE_URL', 'https://db.example.com')
  vi.stubEnv('LITTLE_WORLD_SUPABASE_KEY', 'public-key')
  vi.stubGlobal('fetch', async (url: URL, init: { headers: { authorization: string } }) => {
    const person = people[init.headers.authorization.slice(7)]
    if (!person) return new Response('{}', { status: 401 })
    return Response.json(url.pathname.endsWith('/user') ? { id: person.id } : person.home)
  })
})
afterEach(async () => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  await rm(directory, { recursive: true, force: true })
})
const ask = (who: string, method = 'GET', body?: object, from = origin) =>
  new Request('http://localhost/api/world', {
    method,
    headers: { origin: from, authorization: 'Bearer ' + who },
    body: body && JSON.stringify(body),
  })

describe('requests from Our Little World', () => {
  it('lets both members see and finish the same goals', async () => {
    const { GET, POST, PATCH } = await import('./route')
    const added = await POST(ask('one', 'POST', { title: '一起看海' }))
    expect(added.status).toBe(201)
    const { data: item } = await added.json()
    const done = await PATCH(ask('two', 'PATCH', { ...item, isCompleted: true }))
    expect((await done.json()).data.isCompleted).toBe(true)
    expect((await PATCH(ask('one', 'PATCH', { ...item, isCompleted: false }))).status).toBe(409)
    const answer = await GET(ask('one'))
    expect(answer.headers.get('access-control-allow-origin')).toBe(origin)
    expect((await answer.json()).data.items).toMatchObject([{ id: item.id, isCompleted: true }])
  })
  it('refuses other websites, bad tokens and people without a room', async () => {
    const { GET } = await import('./route')
    const evil = await GET(ask('one', 'GET', undefined, 'https://evil.example.com'))
    expect(evil.status).toBe(403)
    expect(evil.headers.get('access-control-allow-origin')).toBe(origin)
    expect((await GET(ask('forged'))).status).toBe(401)
    expect((await GET(ask('homeless'))).status).toBe(403)
  })
  it('signs the member in with a cookie next-auth accepts', async () => {
    const { POST } = await import('./session/route')
    const answer = await POST(ask('one', 'POST'))
    const cookie = answer.headers.get('set-cookie')!
    expect(cookie).toContain('HttpOnly')
    const { decode } = await import('next-auth/jwt')
    const { authOptions } = await import('@/lib/auth')
    const token = await decode({
      token: cookie.match(/session-token=([^;]+)/)![1],
      secret: authOptions.secret!,
    })
    const session = await authOptions.callbacks!.jwt!({ token } as never)
    expect(session).toMatchObject({ name: '甲', authProvider: 'world' })
  })
})
