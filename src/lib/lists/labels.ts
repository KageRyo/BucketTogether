import type { ItemPriority, MemberRole } from '@/lib/data'

export const roleLabels: Record<MemberRole, string> = {
  owner: '擁有者',
  editor: '可編輯',
  viewer: '僅查看',
}
export const priorityLabels: Record<ItemPriority, string> = { high: '高', medium: '中', low: '低' }
