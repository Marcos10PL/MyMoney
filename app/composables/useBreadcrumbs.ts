import type { BreadcrumbItem } from '@nuxt/ui'

const SEGMENT_LABELS: Record<string, string> = Object.fromEntries(
  NAV_ITEMS.map((item) => [item.to.split('/').pop(), item.label])
)

export const useBreadcrumbs = (
  title?: MaybeRefOrGetter<string | undefined>
) => {
  const route = useRoute()

  const items = computed<BreadcrumbItem[]>(() => {
    const segments = route.path.split('/').filter(Boolean)
    if (segments.length === 0) return []

    const trail: BreadcrumbItem[] = [
      { label: 'Przegląd', icon: 'i-lucide-house', to: LINKS.DASHBOARD },
    ]
    for (const [i, seg] of segments.entries()) {
      const label = SEGMENT_LABELS[seg]
      const isLast = i === segments.length - 1
      if (!label) {
        trail.push({ label: toValue(title) || 'Szczegóły' })
        break
      }
      trail.push({
        label,
        to: isLast ? undefined : '/' + segments.slice(0, i + 1).join('/'),
      })
    }
    return trail
  })

  return { items }
}
