import { useTranslation } from 'react-i18next'
import type { ContentSection } from '../topics/sections'

export type Page =
  | 'dashboard'
  | 'topics'
  | 'search'
  | 'learningPath'
  | 'reviewPage'
  | 'bookmarks'
  | 'progressPage'
  | 'settings'
  | ContentSection
const navigation: { page: Page; label: string; icon: string }[] = [
  {
    page: 'dashboard',
    label: 'dashboard',
    icon: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  },
  {
    page: 'learningPath',
    label: 'learningPath',
    icon: 'M4 18h4l5-12h7 M5 14l3 4-3 3 M17 3l3 3-3 3',
  },
  {
    page: 'topics',
    label: 'topics',
    icon: 'M3 7l9-4 9 4-9 4-9-4z M3 12l9 4 9-4 M3 17l9 4 9-4',
  },
  {
    page: 'search',
    label: 'search',
    icon: 'M10.5 3a7.5 7.5 0 105.3 12.8L21 21 M16 10.5h-11 M10.5 5v11',
  },
  {
    page: 'vocabulary',
    label: 'vocabulary',
    icon: 'M12 6c-3-3-6-3-9-2v15c3-1 6-1 9 2m0-15c3-3 6-3 9-2v15c-3-1-6-1-9 2m0-15v15',
  },
  {
    page: 'chunks',
    label: 'chunks',
    icon: 'M4 5h4v14H4z M10 5h4v14h-4z M16 6l3-1 3 13-3 1z',
  },
  {
    page: 'sentencePatterns',
    label: 'sentencePatterns',
    icon: 'M4 4h16v12H8l-4 4V4z M7 8h10 M7 12h7',
  },
  {
    page: 'grammar',
    label: 'grammar',
    icon: 'M5 3h14v18H5z M8 7h8 M8 11h8 M8 15h5',
  },
  {
    page: 'conversations',
    label: 'conversations',
    icon: 'M3 4h13v10H8l-5 4V4z M16 8h5v10h-3l-3 3v-7',
  },
  {
    page: 'listening',
    label: 'listening',
    icon: 'M4 13v-2a8 8 0 0116 0v2 M4 13h4v7H4z M16 13h4v7h-4z',
  },
  {
    page: 'exercises',
    label: 'exercises',
    icon: 'M6 4h12v17H6z M9 4V2h6v2 M9 10l2 2 4-4 M9 16h6',
  },
  {
    page: 'reviewPage',
    label: 'reviewPageShort',
    icon: 'M20 7v5h-5 M4 17v-5h5 M5 9a7 7 0 0112-3l3 3 M19 15a7 7 0 01-12 3l-3-3',
  },
  { page: 'bookmarks', label: 'bookmarks', icon: 'M6 3h12v18l-6-4-6 4V3z' },
  {
    page: 'progressPage',
    label: 'progress',
    icon: 'M4 20V11 M9 20V7 M14 20v-6 M19 20V4',
  },
  {
    page: 'settings',
    label: 'settings',
    icon: 'M12 3l2 2 3-.3 1 3 2 2-1 3 1 3-2 2-1 3-3-.3-2 2-2-2-3 .3-1-3-2-2 1-3-1-3 2-2 1-3 3 .3z M12 9a3 3 0 100 6 3 3 0 000-6z',
  },
]
export function Sidebar({
  page,
  onNavigate,
}: {
  page: Page
  onNavigate: (page: Page) => void
}) {
  const { t } = useTranslation()
  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="brand-mark" aria-hidden="true">
          L
        </span>
        <div>
          <strong>{t('title')}</strong>
          <small>{t('subtitle')}</small>
        </div>
      </div>
      <nav aria-label={t('title')}>
        {navigation.map((item) => (
          <button
            key={item.page}
            type="button"
            className={page === item.page ? 'nav-item active' : 'nav-item'}
            onClick={() => onNavigate(item.page)}
            aria-current={page === item.page ? 'page' : undefined}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d={item.icon} />
            </svg>
            <span>{t(item.label)}</span>
          </button>
        ))}
      </nav>
    </aside>
  )
}
