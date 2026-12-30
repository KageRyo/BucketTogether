import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import type { ListDetails } from '@/lib/data'
import { LIST_TEMPLATES } from '@/lib/lists/templates'
import { GET, POST } from './route'

const session = vi.hoisted(() => ({ user: { id: '00000000-0000-4000-8000-000000000003' } }))
vi.mock('next-auth', () => ({ getServerSession: async () => session }))

let directory: string
beforeAll(async () => {
  directory = await mkdtemp(path.join(tmpdir(), 'bucket-lists-route-'))
  vi.stubEnv('DATA_BACKEND', 'local')
  vi.stubEnv('LOCAL_DATA_FILE', path.join(directory, 'data.json'))
  vi.stubEnv('NEXTAUTH_URL', 'http://localhost')
})
afterAll(async () => {
  vi.unstubAllEnvs()
  await rm(directory, { recursive: true, force: true })
})

async function create(body: unknown) {
  const response = await POST(
    new Request('http://localhost/api/lists', {
      method: 'POST',
      headers: { origin: 'http://localhost' },
      body: JSON.stringify(body),
    }),
  )
  return { status: response.status, ...((await response.json()) as { data: ListDetails }) }
}

it('takes template content from the server and ignores items sent by the client', async () => {
  const injected = [{ name: 'Injected', items: [{ title: 'Injected' }] }]
  const [template] = LIST_TEMPLATES
  const created = await create({
    title: 'From template',
    templateId: template.id,
    categories: injected,
    items: [{ title: 'Injected' }],
  })
  expect(created.status).toBe(201)
  expect(created.data.categories.map((c) => c.name)).toEqual(template.categories.map((c) => c.name))
  expect(created.data.items.map((i) => i.title)).toEqual(
    template.categories.flatMap((c) => c.items),
  )

  const blank = await create({ title: 'Blank', categories: injected })
  expect(blank.data.categories.map((c) => c.name)).toEqual(['Injected'])
  expect(blank.data.items).toEqual([])
})
it('rejects an unknown template without creating a list', async () => {
  const count = async () => ((await (await GET()).json()) as { data: unknown[] }).data.length
  const before = await count()
  for (const templateId of ['missing', '__proto__', 0, {}])
    expect((await create({ title: 'Unknown', templateId })).status).toBe(400)
  expect(await count()).toBe(before)
})
