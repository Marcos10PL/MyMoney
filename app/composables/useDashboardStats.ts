export const DASHBOARD_STATS_KEY = 'dashboard-stats'
export const DASHBOARD_RECENT_TX_KEY = 'dashboard-recent-transactions'

export const useDashboardStats = () =>
  useLazyFetch('/api/stats', {
    key: DASHBOARD_STATS_KEY,
    transform: (res) => res.data,
  })

export const refreshDashboard = () =>
  refreshNuxtData([DASHBOARD_STATS_KEY, DASHBOARD_RECENT_TX_KEY])
