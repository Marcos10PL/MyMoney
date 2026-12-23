export const ACTIONS_ID_COLUMN = 'actions'

// a shorter list is read at a glance, without a search field
export const SEARCH_FROM = 10

// the account picker's choice for a trade from outside the app
export const OUTSIDE_APP = 'outside'
export const OUTSIDE_APP_LABEL = 'Spoza aplikacji'

// a table closing a panel: the panel's bottom padding would lift the message
export const PANEL_TABLE_UI = { empty: 'pt-[2.625rem] pb-[1.375rem]' }

export const CATEGORY_TYPES_LABELS = {
  income: 'Przychód',
  expense: 'Wydatek',
} as const satisfies Record<AppCategoryType, string>

export const ACCOUNT_TYPES_LABELS = {
  bank: 'Bank',
  investment: 'Inwestycje',
  cash: 'Gotówka',
  other: 'Inne',
} as const satisfies Record<AppAccountType, string>

// investments share the trades' cyan, cash a green apart from income's
export const ACCOUNT_TYPE_VISUALS = {
  bank: { icon: 'i-lucide-landmark', box: 'bg-mm-violet/10 text-mm-violet' },
  investment: {
    icon: 'i-lucide-chart-candlestick',
    box: 'bg-mm-cyan/10 text-mm-cyan',
  },
  cash: {
    icon: 'i-lucide-banknote',
    box: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  },
  other: { icon: 'i-lucide-wallet', box: 'bg-elevated text-toned' },
} as const satisfies Record<AppAccountType, { icon: string; box: string }>

export const TRANSACTION_TYPES_LABELS = {
  income: 'Przychód',
  expense: 'Wydatek',
  loan_given: 'Pożyczka',
  loan_returned: 'Spłata',
  transfer: 'Przelew własny',
  investment_buy: 'Zakup aktywa',
  investment_sell: 'Sprzedaż aktywa',
  adjustment: 'Korekta salda',
} as const satisfies Record<AppTransactionType, string>

export const TRANSACTION_TYPE_VISUALS: Record<
  AppTransactionType,
  {
    icon: string
    box: string
    sign: '+' | '-' | ''
    signed?: boolean
    amount: string
    text: string
  }
> = {
  income: {
    icon: 'i-lucide-arrow-down-left',
    box: 'bg-mm-gain/10 text-mm-gain',
    sign: '+',
    amount: 'text-mm-gain',
    text: 'text-mm-gain',
  },
  expense: {
    icon: 'i-lucide-arrow-up-right',
    box: 'bg-mm-loss/10 text-mm-loss',
    sign: '-',
    amount: 'text-mm-loss',
    text: 'text-mm-loss',
  },
  investment_buy: {
    icon: 'i-lucide-diamond-plus',
    box: 'bg-mm-cyan/10 text-mm-cyan',
    sign: '-',
    amount: 'text-highlighted',
    text: 'text-mm-cyan',
  },
  investment_sell: {
    icon: 'i-lucide-diamond-minus',
    box: 'bg-teal-500/10 text-teal-600 dark:text-teal-400',
    sign: '+',
    amount: 'text-highlighted',
    text: 'text-teal-600 dark:text-teal-400',
  },
  transfer: {
    icon: 'i-lucide-arrow-left-right',
    box: 'bg-accented text-toned',
    sign: '',
    amount: 'text-highlighted',
    text: 'text-toned',
  },
  loan_given: {
    icon: 'i-lucide-hand-coins',
    box: 'bg-warning/10 text-mm-warning-text',
    sign: '-',
    amount: 'text-mm-warning-text',
    text: 'text-mm-warning-text',
  },
  adjustment: {
    icon: 'i-lucide-scale',
    box: 'bg-accented text-toned',
    sign: '',
    signed: true,
    amount: 'text-highlighted',
    text: 'text-toned',
  },
  loan_returned: {
    icon: 'i-lucide-handshake',
    box: 'bg-[oklch(0.75_0.15_112)]/8 text-[oklch(0.55_0.13_112)] dark:text-[oklch(0.85_0.14_112)]',
    sign: '+',
    amount: 'text-[oklch(0.55_0.13_112)] dark:text-[oklch(0.85_0.14_112)]',
    text: 'text-[oklch(0.55_0.13_112)] dark:text-[oklch(0.85_0.14_112)]',
  },
}

export const ASSET_TYPE_META = {
  treasury_bonds: {
    label: 'Obligacje skarbowe',
    color: '#6366f1',
    icon: 'i-lucide-scroll-text',
  },
  corporate_bonds: {
    label: 'Obligacje korporacyjne',
    color: '#a855f7',
    icon: 'i-lucide-file-text',
  },
  etf: { label: 'ETF', color: '#22d3ee', icon: 'i-lucide-trending-up' },
  funds: {
    label: 'Fundusze inwestycyjne',
    color: '#0ea5e9',
    icon: 'i-lucide-layers',
  },
  stocks: {
    label: 'Akcje',
    color: '#10b981',
    icon: 'i-lucide-chart-candlestick',
  },
  commodities: { label: 'Surowce', color: '#f59e0b', icon: 'i-lucide-gem' },
  crypto: { label: 'Kryptowaluty', color: '#8b5cf6', icon: 'i-lucide-bitcoin' },
  real_estate: {
    label: 'Nieruchomości',
    color: '#f97316',
    icon: 'i-lucide-building-2',
  },
  other: { label: 'Inne', color: '#84cc16', icon: 'i-lucide-package' },
} as const satisfies Record<
  AppAssetType,
  { label: string; color: string; icon: string }
>

// a hex, so a style, not a class
export const assetTypeBox = (type: AppAssetType) => ({
  backgroundColor: `${ASSET_TYPE_META[type].color}1f`,
  color: ASSET_TYPE_META[type].color,
})

export const sectionColor = (index: number) =>
  CHART_PALETTE[index % CHART_PALETTE.length]!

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
  REGISTER: '/register',
  TRANSACTIONS: '/transactions',
  ANALYSIS: '/analysis',
  ACCOUNTS: '/accounts',
  CATEGORIES: '/categories',
  PORTFOLIOS: '/portfolios',
  ASSETS: '/assets',
} as const

type NavItem = { label: string; icon: string; to: string }

export const NAV_ITEMS: NavItem[] = [
  { label: 'Przegląd', icon: 'i-lucide-house', to: LINKS.DASHBOARD },
  {
    label: 'Transakcje',
    icon: 'i-lucide-arrow-up-down',
    to: LINKS.TRANSACTIONS,
  },
  { label: 'Portfele', icon: 'i-lucide-briefcase', to: LINKS.PORTFOLIOS },
  { label: 'Aktywa', icon: 'i-lucide-trending-up', to: LINKS.ASSETS },
  { label: 'Konta', icon: 'i-lucide-wallet', to: LINKS.ACCOUNTS },
  { label: 'Analiza', icon: 'i-lucide-chart-column', to: LINKS.ANALYSIS },
  { label: 'Kategorie', icon: 'i-lucide-tag', to: LINKS.CATEGORIES },
]

export const CATEGORY_TABS = [
  { label: 'Wydatki', value: 'expense' },
  { label: 'Przychody', value: 'income' },
] as const satisfies { label: string; value: AppCategoryType }[]

export const CATEGORY_TABS_BAR = {
  expense: 'bg-mm-bar-expense',
  income: 'bg-mm-bar-income',
} as const satisfies Record<AppCategoryType, string>

// FRAME_GAP: an inner 2px ring, so the hover tint sits inside the frame
export const FRAME = 'rounded-lg ring ring-default bg-muted'
export const FRAME_GAP = 'rounded-lg inset-ring-2 inset-ring-(--ui-bg-muted)'
export const FRAMED_BUTTON = `${FRAME} ${FRAME_GAP}`
