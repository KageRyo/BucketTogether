import { LIST_TEMPLATES } from '@/lib/lists/templates'

const BLANK = { id: '', name: '空白清單', description: '從零開始，目標自己加。' }

export function TemplatePicker({
  value,
  onChange,
}: {
  value: string
  onChange: (templateId: string) => void
}) {
  const selected = LIST_TEMPLATES.find((template) => template.id === value)
  return (
    <section className="ts-box" aria-label="清單範本">
      <div className="ts-content app-stack">
        <fieldset className="app-choices">
          <legend className="ts-header">要從哪裡開始？</legend>
          {[BLANK, ...LIST_TEMPLATES].map((option) => (
            <label key={option.id} className="app-choice">
              <input
                type="radio"
                name="template"
                value={option.id}
                checked={option.id === value}
                onChange={() => onChange(option.id)}
              />
              <span>
                <span className="ts-text is-bold">{option.name}</span>
                <br />
                <span className="ts-text is-secondary is-small">{option.description}</span>
              </span>
            </label>
          ))}
        </fieldset>
        <p role="status">
          {selected
            ? `「${selected.name}」會加入 ${selected.categories.length} 個分類、${selected.categories.flatMap((category) => category.items).length} 個目標，建立後都可以修改或刪除。`
            : '空白清單不會加入目標，分類可以在下方設定。'}
        </p>
        {selected && (
          <div className="app-template-preview">
            {selected.categories.map((category) => (
              <div key={category.name}>
                <h3 className="ts-text is-bold">
                  <span className="app-dot" style={{ background: category.color }}></span>
                  {category.name}
                </h3>
                <ul>
                  {category.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
