import { NextResponse } from 'next/server'
import { DataError, getDataRepository } from '@/lib/data'
import { apiErrorResponse, optionalString, readJsonObject, requireApiUserId } from '@/lib/http/api'
import { templateCategories } from '@/lib/lists/templates'

// GET /api/lists - 取得當前使用者可查看的清單
export async function GET() {
  try {
    const userId = await requireApiUserId()
    const lists = await getDataRepository().listLists(userId)
    return NextResponse.json({ data: lists })
  } catch (error) {
    return apiErrorResponse(error)
  }
}

// 只取分類名稱與顏色；初始目標只能來自伺服器端的範本
function clientCategories(value: unknown) {
  if (!Array.isArray(value)) return []
  return value.flatMap((category) => {
    if (!category || typeof category !== 'object' || Array.isArray(category)) return []
    const record = category as Record<string, unknown>
    const name = optionalString(record.name)
    if (!name) return []
    return [{ name, color: optionalString(record.color) }]
  })
}

// POST /api/lists - 建立清單，可選擇範本或自訂初始分類
export async function POST(request: Request) {
  try {
    const userId = await requireApiUserId(request)
    const body = await readJsonObject(request)
    const categories =
      body.templateId == null
        ? clientCategories(body.categories)
        : templateCategories(body.templateId)
    if (!categories) throw new DataError('VALIDATION_ERROR', '找不到這個範本，請重新選擇')

    const list = await getDataRepository().createList(userId, {
      title: optionalString(body.title) || '',
      description: optionalString(body.description),
      categories,
    })

    return NextResponse.json({ data: list, message: '清單建立成功' }, { status: 201 })
  } catch (error) {
    return apiErrorResponse(error)
  }
}
