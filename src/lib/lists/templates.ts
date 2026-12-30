import type { CreateListInput } from '@/lib/data/types'

export interface ListTemplate {
  id: string
  name: string
  description: string
  categories: ReadonlyArray<{ name: string; color: string; items: readonly string[] }>
}

export const LIST_TEMPLATES: readonly ListTemplate[] = [
  {
    id: 'couple',
    name: '情侶清單',
    description: '約會、日常和紀念，兩個人慢慢完成。',
    categories: [
      {
        name: '約會',
        color: '#ec4899',
        items: ['輪流安排約會，當天才公布行程', '再去一次第一次約會的地方', '找一天收起手機，好好聊天'],
      },
      {
        name: '日常',
        color: '#22c55e',
        items: ['一起學會一道新料理', '交換一部最喜歡的電影', '挑一個新興趣，一起試一個月'],
      },
      {
        name: '紀念',
        color: '#8b5cf6',
        items: ['拍一張每年都能重拍的合照', '寫一封信給一年後的對方', '把今年的照片做成相簿'],
      },
    ],
  },
  {
    id: 'travel',
    name: '旅行願望',
    description: '從週末小旅行到一起出國。',
    categories: [
      {
        name: '行前準備',
        color: '#3b82f6',
        items: ['每個人列出最想去的三個地方', '談好旅費預算和存錢方式', '找出大家都能請假的日期'],
      },
      {
        name: '國內',
        color: '#22c55e',
        items: ['搭火車去一個沒去過的縣市', '找個週末去看海', '在外地的市場吃早餐'],
      },
      {
        name: '國外',
        color: '#06b6d4',
        items: ['去一個大家都沒去過的國家', '出發前學會十句當地的話', '在旅途中寄一張明信片給自己'],
      },
    ],
  },
  {
    id: 'food',
    name: '美食探索',
    description: '想吃的店、想學的菜，先記下來。',
    categories: [
      {
        name: '想吃的店',
        color: '#ef4444',
        items: ['每個人推薦一間口袋名單', '訂位去一間一直想去的店', '逛夜市，每攤只買一份一起分'],
      },
      {
        name: '自己做',
        color: '#f97316',
        items: ['向長輩或朋友學一道拿手菜', '一起包水餃', '辦一場一人帶一道菜的聚餐'],
      },
      {
        name: '第一次嘗試',
        color: '#eab308',
        items: ['吃一種沒吃過的異國料理', '買一種沒煮過的當季食材', '去上一堂料理或烘焙課'],
      },
    ],
  },
  {
    id: 'yearly',
    name: '年度目標',
    description: '今年想做到的事，互相提醒進度。',
    categories: [
      {
        name: '健康',
        color: '#22c55e',
        items: ['每週找一天一起運動或散步', '安排一次健康檢查', '連續兩週在固定時間睡覺'],
      },
      {
        name: '學習',
        color: '#3b82f6',
        items: ['各自讀完三本書，再互相推薦', '一起上一堂沒接觸過的課', '學會一件一直想學的事'],
      },
      {
        name: '生活',
        color: '#8b5cf6',
        items: ['每個月存下一筆固定金額', '一起當一次志工', '年底回顧完成了哪些事'],
      },
    ],
  },
]

/** Turns a template ID into list content, so callers never have to accept items from the client. */
export function templateCategories(id: unknown): CreateListInput['categories'] {
  return LIST_TEMPLATES.find((template) => template.id === id)?.categories.map((category) => ({
    name: category.name,
    color: category.color,
    items: category.items.map((title) => ({ title })),
  }))
}
