import { useTranslation } from 'react-i18next'

export const PAGE_SIZE = 30
export function Pagination({
  page,
  total,
  onChange,
}: {
  page: number
  total: number
  onChange: (page: number) => void
}) {
  const { t } = useTranslation()
  const pages = Math.ceil(total / PAGE_SIZE)
  if (pages <= 1) return null
  return (
    <nav className="pagination" aria-label={t('paginationLabel')}>
      <button
        type="button"
        disabled={page <= 0}
        onClick={() => onChange(page - 1)}
      >
        {t('previousPage')}
      </button>
      <span>{t('pageOf', { current: page + 1, total: pages })}</span>
      <button
        type="button"
        disabled={page >= pages - 1}
        onClick={() => onChange(page + 1)}
      >
        {t('nextPage')}
      </button>
    </nav>
  )
}
