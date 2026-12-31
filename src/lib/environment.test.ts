import { describe, expect, it } from 'vitest'
import { productionEnvironmentErrors } from './environment.mjs'
const configured = {
  DATA_BACKEND: 'supabase',
  DATABASE_URL: 'postgres://user:password@db.example.com/postgres',
  NEXTAUTH_SECRET: 'x'.repeat(64),
  NEXTAUTH_URL: 'https://bucket.example.com',
  LINE_CHANNEL_ID: 'line',
  LINE_CHANNEL_SECRET: 'secret',
  DISCORD_CLIENT_ID: 'discord',
  DISCORD_CLIENT_SECRET: 'secret',
  GOOGLE_CLIENT_ID: 'google',
  GOOGLE_CLIENT_SECRET: 'secret',
  NEXT_PUBLIC_CONTACT_EMAIL: 'help@example.com',
  NEXT_PUBLIC_DATA_REGION: 'Singapore',
  NEXT_PUBLIC_BACKUP_RETENTION_DAYS: '7',
}
const world = {
  LITTLE_WORLD_URL: 'https://world.example.com',
  LITTLE_WORLD_SUPABASE_URL: 'https://db.example.com',
  LITTLE_WORLD_SUPABASE_KEY: 'public-key',
}
const noSignIn = Object.fromEntries(
  Object.entries(configured).filter(([key]) => !/^(LINE|DISCORD|GOOGLE)_/.test(key)),
)
describe('production configuration', () => {
  it('opens with one complete sign-in method, but not with none or a partial one', () => {
    expect(productionEnvironmentErrors({ ...noSignIn, ...world })).toEqual([])
    expect(productionEnvironmentErrors(noSignIn)).toHaveLength(1)
    expect(
      productionEnvironmentErrors({ ...noSignIn, ...world, GOOGLE_CLIENT_ID: 'google' }),
    ).toEqual(['GOOGLE_CLIENT_SECRET is required'])
    expect(
      productionEnvironmentErrors({ ...noSignIn, ...world, LITTLE_WORLD_URL: 'http://a.test' }),
    ).toHaveLength(1)
  })
  it('accepts complete configuration and rejects unsafe storage, secrets and origins', () => {
    expect(productionEnvironmentErrors(configured)).toEqual([])
    for (const overrides of [
      { DATA_BACKEND: 'local' },
      { NEXTAUTH_SECRET: 'short' },
      { NEXTAUTH_URL: 'http://localhost:3000' },
      { DATABASE_SSL: 'disable' },
      { GOOGLE_CLIENT_SECRET: '' },
      { NEXT_PUBLIC_CONTACT_EMAIL: '' },
    ])
      expect(productionEnvironmentErrors({ ...configured, ...overrides }).length).toBeGreaterThan(0)
  })
})
