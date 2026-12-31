import { NextResponse } from 'next/server'
import { requireWorldMember, worldOrigin, type WorldMember } from '@/lib/auth/little-world'
import { getDataRepository, type DataRepository } from '@/lib/data'
import { apiErrorResponse } from './api'

/** Lets Our Little World, and no other website, read the answer. */
function shared(response: NextResponse): NextResponse {
  const origin = worldOrigin()
  response.headers.set('Vary', 'Origin')
  if (origin) {
    response.headers.set('Access-Control-Allow-Origin', origin)
    response.headers.set('Access-Control-Allow-Credentials', 'true')
    response.headers.set('Access-Control-Allow-Headers', 'authorization, content-type')
    response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PATCH')
    response.headers.set('Access-Control-Max-Age', '600')
  }
  return response
}
export const preflight = () => shared(new NextResponse(null, { status: 204 }))
export function worldRoute(
  answer: (
    member: WorldMember,
    repository: DataRepository,
    request: Request,
  ) => Promise<NextResponse>,
) {
  return async (request: Request) => {
    try {
      const repository = getDataRepository()
      return shared(
        await answer(await requireWorldMember(request, repository), repository, request),
      )
    } catch (error) {
      return shared(apiErrorResponse(error))
    }
  }
}
