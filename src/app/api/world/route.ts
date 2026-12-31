import { NextResponse } from 'next/server'
import { DataError, type ListItem } from '@/lib/data'
import { expectedVersion, readJsonObject } from '@/lib/http/api'
import { preflight, worldRoute } from '@/lib/http/world'

const brief = ({ id, title, isCompleted, completedAt, version }: ListItem) => ({
  id,
  title,
  isCompleted,
  completedAt,
  version,
})
export const OPTIONS = preflight
export const GET = worldRoute(async ({ user, listId }, repository) => {
  const list = await repository.getList(user.id, listId)
  return NextResponse.json({ data: { title: list.title, items: list.items.map(brief) } })
})
export const POST = worldRoute(async ({ user, listId }, repository, request) => {
  const { title } = await readJsonObject(request)
  if (typeof title !== 'string') throw new DataError('VALIDATION_ERROR', '請填寫目標名稱')
  const item = await repository.createItem(user.id, listId, { title })
  return NextResponse.json({ data: brief(item) }, { status: 201 })
})
export const PATCH = worldRoute(async ({ user, listId }, repository, request) => {
  const body = await readJsonObject(request)
  if (typeof body.id !== 'string' || typeof body.isCompleted !== 'boolean')
    throw new DataError('VALIDATION_ERROR', '請求內容格式錯誤')
  const item = await repository.updateItem(user.id, listId, body.id, {
    isCompleted: body.isCompleted,
    expectedVersion: expectedVersion(body.version),
  })
  return NextResponse.json({ data: brief(item) })
})
