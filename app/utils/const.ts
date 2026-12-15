export const ACTIONS_ID_COLUMN = 'actions'

export const CATEGORY_TYPES_LABELS = {
  income: 'Przychód',
  expense: 'Wydatek',
} as const satisfies Record<AppCategoryType, string>

export const ACCOUNT_TYPES_LABELS = {
  checking: 'Konto rozliczeniowe',
  savings: 'Konto oszczędnościowe',
  deposit: 'Lokata',
  investment: 'Inwestycja',
  wallet: 'Portfel',
  home: 'Dom',
  other: 'Inne',
} as const satisfies Record<AppAccountType, string>

export const ACCOUNT_DURATION_LABELS = {
  indefinite: 'Nieokreślony',
  fixed: 'Określony',
} as const satisfies Record<AppAccountDuration, string>

export const TRANSACTION_TYPES_LABELS = {
  income: 'Przychód',
  expense: 'Wydatek',
  loan_given: 'Pożyczka udzielona',
  loan_returned: 'Pożyczka zwrócona',
  transfer: 'Przelew własny',
  investment_buy: 'Zakup aktywa',
  investment_sell: 'Sprzedaż aktywa',
} as const satisfies Record<AppTransactionType, string>

export const TRANSACTION_TYPES_COLORS = {
  income: 'success',
  expense: 'error',
  loan_given: 'info',
  loan_returned: 'secondary',
  transfer: 'neutral',
  investment_buy: 'warning',
  investment_sell: 'primary',
} as const satisfies Record<AppTransactionType, string>

export const ASSET_TYPE_META = {
  bonds: { label: 'Obligacje', color: '#6366f1', icon: 'i-lucide-scroll-text' },
  etf: { label: 'ETF', color: '#22d3ee', icon: 'i-lucide-trending-up' },
  stocks: { label: 'Akcje', color: '#10b981', icon: 'i-lucide-bar-chart-2' },
  gold: { label: 'Złoto', color: '#f59e0b', icon: 'i-lucide-gem' },
  real_estate: {
    label: 'Nieruchomości',
    color: '#f97316',
    icon: 'i-lucide-building-2',
  },
  crypto: { label: 'Kryptowaluty', color: '#8b5cf6', icon: 'i-lucide-bitcoin' },
  cash: { label: 'Gotówka', color: '#14b8a6', icon: 'i-lucide-banknote' },
  other: { label: 'Inne', color: '#84cc16', icon: 'i-lucide-package' },
} as const satisfies Record<
  AppAssetType,
  { label: string; color: string; icon: string }
>

export const CHART_PALETTE = [
  '#6366f1',
  '#f59e0b',
  '#10b981',
  '#ef4444',
  '#3b82f6',
  '#8b5cf6',
  '#f97316',
  '#14b8a6',
  '#ec4899',
  '#84cc16',
] as const

export const LINKS = {
  DASHBOARD: '/',
  LOGIN: '/login',
  TRANSACTIONS: '/transactions',
  ACCOUNTS: '/accounts',
  CATEGORIES: '/categories',
  BANKS: '/banks',
  INVESTMENTS: '/investments',
  PORTFOLIOS: '/investments/portfolios',
  ASSETS: '/investments/assets',
} as const

type NavItem = { label: string; icon: string; to: string }

export const NAV_GROUPS: { label?: string; items: NavItem[] }[] = [
  {
    items: [
      { label: 'Przegląd', icon: 'i-lucide-house', to: LINKS.DASHBOARD },
      {
        label: 'Transakcje',
        icon: 'i-lucide-arrow-up-down',
        to: LINKS.TRANSACTIONS,
      },
      { label: 'Konta', icon: 'i-lucide-wallet', to: LINKS.ACCOUNTS },
    ],
  },
  {
    label: 'Inwestycje',
    items: [
      { label: 'Portfele', icon: 'i-lucide-briefcase', to: LINKS.PORTFOLIOS },
      { label: 'Aktywa', icon: 'i-lucide-trending-up', to: LINKS.ASSETS },
    ],
  },
  {
    label: 'Ustawienia',
    items: [
      { label: 'Kategorie', icon: 'i-lucide-tag', to: LINKS.CATEGORIES },
      { label: 'Instytucje', icon: 'i-lucide-building-2', to: LINKS.BANKS },
    ],
  },
]

export const NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items)

export const ACCOUNT_TYPE_ICONS = {
  checking: 'i-heroicons-building-library',
  savings: 'i-heroicons-banknotes',
  deposit: 'i-heroicons-lock-closed',
  investment: 'i-heroicons-chart-bar-square',
  wallet: 'i-heroicons-wallet',
  home: 'i-heroicons-home',
  other: 'i-heroicons-ellipsis-horizontal-circle',
} as const satisfies Record<Account['type'], string>

export const CATEGORY_TABS = [
  { label: 'Wydatki', value: 'expense' },
  { label: 'Przychody', value: 'income' },
] as const satisfies { label: string; value: AppCategoryType }[]

export const CATEGORY_TABS_BAR = {
  expense: 'bg-mm-bar-expense',
  income: 'bg-mm-bar-income',
} as const satisfies Record<AppCategoryType, string>
