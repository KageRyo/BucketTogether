import Link from 'next/link'

export default function HomePage() {
  return (
    <div className="ts-container is-narrow" style={{ paddingTop: '4rem' }}>
      {/* Hero Section */}
      <div className="ts-center" style={{ marginBottom: '3rem' }}>
        <span
          className="ts-icon is-huge is-list-check-icon"
          style={{ color: 'var(--app-primary)' }}
        ></span>
        <h1 className="ts-header is-huge" style={{ marginTop: '1rem' }}>
          BucketTogether
        </h1>
        <p className="ts-text is-secondary is-large">
          和另一半或朋友列出想一起做的事，做完一件勾一件。
        </p>
      </div>

      {/* Feature Cards */}
      <div className="ts-grid is-3-columns is-relaxed" style={{ marginBottom: '3rem' }}>
        <div className="column">
          <div className="ts-box">
            <div className="ts-content is-center-aligned">
              <span
                className="ts-icon is-big is-users-icon"
                style={{ color: 'var(--app-primary)' }}
              ></span>
              <h3 className="ts-header is-center-aligned" style={{ marginTop: '0.5rem' }}>
                共享清單
              </h3>
              <p className="ts-text is-secondary">邀請另一半或朋友一起編輯</p>
            </div>
          </div>
        </div>
        <div className="column">
          <div className="ts-box">
            <div className="ts-content is-center-aligned">
              <span
                className="ts-icon is-big is-palette-icon"
                style={{ color: 'var(--app-primary)' }}
              ></span>
              <h3 className="ts-header is-center-aligned" style={{ marginTop: '0.5rem' }}>
                自訂分類
              </h3>
              <p className="ts-text is-secondary">分類的名稱和顏色自己訂</p>
            </div>
          </div>
        </div>
        <div className="column">
          <div className="ts-box">
            <div className="ts-content is-center-aligned">
              <span
                className="ts-icon is-big is-circle-check-icon"
                style={{ color: 'var(--app-primary)' }}
              ></span>
              <h3 className="ts-header is-center-aligned" style={{ marginTop: '0.5rem' }}>
                進度追蹤
              </h3>
              <p className="ts-text is-secondary">隨時看得到完成了幾個</p>
            </div>
          </div>
        </div>
      </div>

      {/* CTA Button */}
      <div className="ts-center">
        <Link href="/login" className="ts-button is-primary is-large is-start-icon">
          <span className="ts-icon is-users-icon"></span>
          登入，開始列清單
        </Link>
      </div>

      <p className="ts-center" style={{ marginTop: '1rem' }}>
        目前使用 Our Little World 的帳號登入
      </p>
      {/* Footer */}
      <footer className="ts-center" style={{ marginTop: '4rem', paddingBottom: '2rem' }}>
        <p className="ts-text is-secondary is-small">
          © 2026 BucketTogether. Made with ❤️ by Chien-Hsun Chang.
        </p>
      </footer>
    </div>
  )
}
