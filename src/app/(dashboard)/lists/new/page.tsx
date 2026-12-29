'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { TemplatePicker } from '@/components/lists/template-picker'
import type { ListDetails } from '@/lib/data'
import { apiRequest } from '@/lib/http/client'

interface CategoryInput {
  name: string
  color: string
}

const defaultColors = [
  '#ef4444',
  '#f97316',
  '#eab308',
  '#22c55e',
  '#06b6d4',
  '#3b82f6',
  '#8b5cf6',
  '#ec4899',
]

export default function NewListPage() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [templateId, setTemplateId] = useState('')
  const [categories, setCategories] = useState<CategoryInput[]>([
    { name: '旅遊', color: '#3b82f6' },
    { name: '美食', color: '#ef4444' },
    { name: '體驗', color: '#22c55e' },
  ])

  const addCategory = () => {
    const colorIndex = categories.length % defaultColors.length
    setCategories([...categories, { name: '', color: defaultColors[colorIndex] }])
  }

  const removeCategory = (index: number) => {
    setCategories(categories.filter((_, i) => i !== index))
  }

  const updateCategory = (index: number, field: keyof CategoryInput, value: string) => {
    const updated = [...categories]
    updated[index][field] = value
    setCategories(updated)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')

    try {
      // 範本只送 ID，內容由伺服器決定
      const list = await apiRequest<ListDetails>('/api/lists', {
        method: 'POST',
        body: JSON.stringify({
          title,
          description,
          ...(templateId
            ? { templateId }
            : { categories: categories.filter((c) => c.name.trim()) }),
        }),
      })

      // 換頁前按鈕保持停用，避免重複建立
      router.push(`/lists/${list.id}`)
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : '建立清單失敗')
      setIsLoading(false)
    }
  }

  return (
    <div className="ts-container is-narrow" style={{ paddingTop: '2rem', paddingBottom: '2rem' }}>
      {/* Header */}
      <div style={{ marginBottom: '2rem' }}>
        <Link href="/dashboard" className="ts-text is-link is-small">
          <span className="ts-icon is-arrow-left-icon"></span>
          返回首頁
        </Link>
        <h1 className="ts-header is-large" style={{ marginTop: '0.5rem' }}>
          建立新清單
        </h1>
        <p className="ts-text is-secondary">設定你的願望清單基本資訊，並邀請夥伴一起加入</p>
      </div>

      <form onSubmit={handleSubmit} className="app-stack">
        <TemplatePicker value={templateId} onChange={setTemplateId} />

        {/* Basic Info */}
        <div className="ts-box">
          <div className="ts-content">
            <h3 className="ts-header">基本資訊</h3>

            <div className="app-stack">
              <label>
                清單名稱
                <input
                  type="text"
                  className="app-field"
                  maxLength={255}
                  placeholder="例如：今年想一起完成的事"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </label>

              <label>
                清單描述（選填）
                <textarea
                  className="app-field"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </label>
            </div>
          </div>
        </div>

        {/* Categories */}
        {!templateId && (
          <div className="ts-box">
            <div className="ts-content">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 className="ts-header">分類標籤</h3>
                <button
                  type="button"
                  onClick={addCategory}
                  className="ts-button is-small is-outlined"
                >
                  <span className="ts-icon is-plus-icon"></span>
                  新增分類
                </button>
              </div>
              <p className="ts-text is-secondary is-small">建立後還可以再新增或修改。</p>

              <div className="ts-wrap is-vertical" style={{ gap: '0.5rem', marginTop: '1rem' }}>
                {categories.map((category, index) => (
                  <div key={index} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <input
                      type="color"
                      aria-label={`分類 ${index + 1} 的顏色`}
                      value={category.color}
                      onChange={(e) => updateCategory(index, 'color', e.target.value)}
                      style={{ width: '40px', height: '40px', border: 'none', cursor: 'pointer' }}
                    />
                    <div className="ts-input is-fluid">
                      <input
                        type="text"
                        aria-label={`分類 ${index + 1} 的名稱`}
                        placeholder="分類名稱"
                        maxLength={100}
                        value={category.name}
                        onChange={(e) => updateCategory(index, 'name', e.target.value)}
                      />
                    </div>
                    <button
                      type="button"
                      aria-label={`移除分類 ${category.name || index + 1}`}
                      onClick={() => removeCategory(index)}
                      className="ts-button is-icon is-ghost"
                    >
                      <span className="ts-icon is-xmark-icon"></span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        <p className="ts-text is-secondary">
          建立後，可在清單頁產生邀請連結分享給夥伴。
        </p>

        {error && (
          <div role="alert" className="ts-notice is-negative">
            <div className="content">{error}</div>
          </div>
        )}

        {/* Submit */}
        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
          <Link href="/dashboard" className="ts-button is-outlined">
            取消
          </Link>
          <button type="submit" className="ts-button is-primary" disabled={isLoading || !title}>
            {isLoading ? (
              <>
                <span className="ts-icon is-spinning is-spinner-icon"></span>
                建立中...
              </>
            ) : (
              <>
                <span className="ts-icon is-check-icon"></span>
                建立清單
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  )
}
