export const DASHBOARD_STATS_KEY = 'dashboard-stats'
export const DASHBOARD_RECENT_TX_KEY = 'dashboard-recent-transactions'

export const useDashboardStats = () =>
  usePageData(
    DASHBOARD_STATS_KEY,
    (fetch) => fetch('/api/stats').then((r) => r.data),
    'Nie udało się pobrać przeglądu'
  )

export const refreshDashboard = () =>
  refreshNuxtData([DASHBOARD_STATS_KEY, DASHBOARD_RECENT_TX_KEY])
