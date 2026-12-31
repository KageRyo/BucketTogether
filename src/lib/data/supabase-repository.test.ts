import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import postgres from 'postgres'
import { readFile, readdir } from 'node:fs/promises'
import { templateCategories } from '../lists/templates'
import { SupabaseRepository } from './supabase-repository'
import { repositoryContract } from './repository-contract'

const url = process.env.TEST_DATABASE_URL
const integration = url ? describe : describe.skip
integration('Supabase PostgreSQL integration (disposable database only)', () => {
  const db = postgres(url!, {
    prepare: false,
    max: 5,
    types: {
      date: { to: 1082, from: [1082], serialize: (v: string) => v, parse: (v: string) => v },
    },
  })
  beforeAll(async () => {
    // Refuse any database not explicitly named as a test database.
    const [{ current_database: name }] = await db`SELECT current_database()`
    if (!name.endsWith('_test'))
      throw new Error('TEST_DATABASE_URL must point to a database ending in _test')
    const [{ exists }] =
      await db`SELECT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'users')`
    if (!exists)
      for (const name of (await readdir('supabase/migrations')).sort())
        await db.unsafe(await readFile(`supabase/migrations/${name}`, 'utf8'))
  })
  afterAll(async () => {
    await db.end()
  })
  repositoryContract('PostgreSQL repository contract', async () => {
    await db`TRUNCATE users, rate_limits CASCADE`
    return {
      repository: new SupabaseRepository(db),
      cleanup: async () => {},
      grantAdmin: async (userId) => {
        await db`UPDATE users SET role = 'admin' WHERE id = ${userId}`
      },
    }
  })
  it('denies table reads to an unprivileged client even if SELECT is granted', async () => {
    const repository = new SupabaseRepository(db)
    const owner = await repository.resolveOAuthUser({
      provider: 'line',
      providerAccountId: 'rls',
      displayName: 'RLS fixture',
    })
    await repository.createList(owner.id, { title: 'RLS fixture' })
    const role = `bucket_client_${Date.now()}`
    await db.begin(async (tx) => {
      await tx`CREATE ROLE ${tx(role)} NOLOGIN`
      await tx`GRANT USAGE ON SCHEMA public TO ${tx(role)}`
      await tx`GRANT SELECT ON users, lists, oauth_identities, invite_links TO ${tx(role)}`
      await tx`SET LOCAL ROLE ${tx(role)}`
      const [counts] =
        await tx`SELECT (SELECT count(*)::int FROM users) AS users, (SELECT count(*)::int FROM lists) AS lists, (SELECT count(*)::int FROM oauth_identities) AS identities, (SELECT count(*)::int FROM invite_links) AS invites`
      expect(counts).toEqual({ users: 0, lists: 0, identities: 0, invites: 0 })
      await tx`RESET ROLE`
      await tx`DROP OWNED BY ${tx(role)}`
      await tx`DROP ROLE ${tx(role)}`
    })
  })
  it('removes long-expired limits and invites but keeps recent ones', async () => {
    await db`TRUNCATE users, rate_limits CASCADE`
    const repo = new SupabaseRepository(db)
    const { id } = await repo.resolveOAuthUser({
      provider: 'line',
      providerAccountId: 'expired',
      displayName: 'Expired',
    })
    const list = await repo.createList(id, { title: 'Expired' })
    const old = await repo.createInviteLink(id, list.id, 'viewer')
    const recent = await repo.createInviteLink(id, list.id, 'viewer')
    await db`UPDATE invite_links SET expires_at = now() - interval '31 days' WHERE id = ${old.id}`
    await db`UPDATE invite_links SET expires_at = now() - interval '29 days' WHERE id = ${recent.id}`
    await db`INSERT INTO rate_limits VALUES ('old', 1, now() - interval '2 days'), ('new', 1, now())`
    await repo.removeExpired()
    expect((await db`SELECT id FROM invite_links`).map((r) => r.id)).toEqual([recent.id])
    expect((await db`SELECT key FROM rate_limits`).map((r) => r.key)).toEqual(['new'])
  })
  it('rolls back list and owner creation if a category is invalid', async () => {
    const repo = new SupabaseRepository(db)
    const user = await repo.resolveOAuthUser({
      provider: 'line',
      providerAccountId: 'rollback',
      displayName: 'Rollback',
    })
    await expect(
      repo.createList(user.id, {
        title: 'Rollback',
        categories: [{ name: 'Invalid', color: 'bad' }],
      }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' })
    expect(await repo.listLists(user.id)).toEqual([])
  })
  it('leaves no rows behind when the database fails partway through a template', async () => {
    await db`TRUNCATE users, rate_limits CASCADE`
    const repo = new SupabaseRepository(db)
    const user = await repo.resolveOAuthUser({
      provider: 'line',
      providerAccountId: 'partial-template',
      displayName: 'Partial',
    })
    const input = { title: 'Partial', categories: templateCategories('travel') }
    const counts = async () =>
      (
        await db`SELECT (SELECT count(*)::int FROM lists) AS lists, (SELECT count(*)::int FROM list_members) AS members, (SELECT count(*)::int FROM categories) AS categories, (SELECT count(*)::int FROM items) AS items`
      )[0]
    await db.unsafe(`
      CREATE FUNCTION fail_fifth_item() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN RAISE EXCEPTION 'forced failure after % items', NEW."order"; END $$;
      CREATE TRIGGER fail_fifth_item BEFORE INSERT ON items
      FOR EACH ROW WHEN (NEW."order" = 4) EXECUTE FUNCTION fail_fifth_item()`)
    try {
      await expect(repo.createList(user.id, input)).rejects.toThrow('forced failure after 4 items')
      expect(await counts()).toEqual({ lists: 0, members: 0, categories: 0, items: 0 })
    } finally {
      await db.unsafe('DROP TRIGGER fail_fifth_item ON items; DROP FUNCTION fail_fifth_item()')
    }
    await repo.createList(user.id, input)
    expect(await counts()).toEqual({ lists: 1, members: 1, categories: 3, items: 9 })
  })
  it('deduplicates concurrent first logins and rejects expired invitations', async () => {
    const repo = new SupabaseRepository(db)
    const profile = { provider: 'google' as const, providerAccountId: 'race', displayName: 'Race' }
    const users = await Promise.all([
      repo.resolveOAuthUser(profile),
      repo.resolveOAuthUser(profile),
    ])
    expect(users[0].id).toBe(users[1].id)
    const list = await repo.createList(users[0].id, { title: 'Expiry' })
    const invite = await repo.createInviteLink(users[0].id, list.id, 'editor')
    await db`UPDATE invite_links SET expires_at = now() - interval '1 second' WHERE id = ${invite.id}`
    await expect(repo.acceptInviteLink(users[0].id, invite.token)).rejects.toMatchObject({
      code: 'NOT_FOUND',
    })
  })
  it('refuses legacy email invitations on the public storage backend', async () => {
    const repo = new SupabaseRepository(db)
    const owner = await repo.resolveOAuthUser({
      provider: 'google',
      providerAccountId: 'legacy-owner',
      displayName: 'Owner',
    })
    await repo.resolveOAuthUser({
      provider: 'discord',
      providerAccountId: 'legacy-target',
      displayName: 'Target',
      email: 'unverified@example.com',
    })
    const list = await repo.createList(owner.id, { title: 'Private' })
    await expect(
      repo.inviteMember(owner.id, list.id, 'unverified@example.com', 'editor'),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' })
    expect(await repo.listMembers(owner.id, list.id)).toHaveLength(1)
  })
  it('resets expired rate limits and shares state across repository instances', async () => {
    const one = new SupabaseRepository(db)
    const two = new SupabaseRepository(db)
    expect(await one.consumeRateLimit('shared', 1, 60)).toBe(true)
    expect(await two.consumeRateLimit('shared', 1, 60)).toBe(false)
    await db`UPDATE rate_limits SET expires_at = now() - interval '1 second' WHERE key = 'shared'`
    expect(await two.consumeRateLimit('shared', 1, 60)).toBe(true)
  })
})
