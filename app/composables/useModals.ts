import {
  LazyDashboardCategoryStatsModal,
  LazyDashboardDebtorsModal,
  LazyPortfoliosDepositSimulatorModal,
  LazyModalFormAccount,
  LazyModalFormAccountDelete,
  LazyModalFormAccountReconcile,
  LazyModalFormAssetDelete,
  LazyModalFormAsset,
  LazyModalFormAssetValue,
  LazyModalFormBank,
  LazyModalFormCategory,
  LazyModalFormCategoryDelete,
  LazyModalFormInvestmentBuy,
  LazyModalFormPortfolio,
  LazyModalFormPortfolioItem,
  LazyModalFormPortfolioSection,
  LazyModalFormTransaction,
  LazyUiConfirmModal,
} from '#components'

type Overlay = ReturnType<typeof useOverlay>

const factories = {
  account: (o: Overlay) =>
    o.create(LazyModalFormAccount, { destroyOnClose: true }),
  accountDelete: (o: Overlay) =>
    o.create(LazyModalFormAccountDelete, { destroyOnClose: true }),
  accountReconcile: (o: Overlay) =>
    o.create(LazyModalFormAccountReconcile, { destroyOnClose: true }),
  assetDelete: (o: Overlay) =>
    o.create(LazyModalFormAssetDelete, { destroyOnClose: true }),
  bank: (o: Overlay) => o.create(LazyModalFormBank, { destroyOnClose: true }),
  category: (o: Overlay) =>
    o.create(LazyModalFormCategory, { destroyOnClose: true }),
  categoryDelete: (o: Overlay) =>
    o.create(LazyModalFormCategoryDelete, { destroyOnClose: true }),
  transaction: (o: Overlay) =>
    o.create(LazyModalFormTransaction, { destroyOnClose: true }),
  asset: (o: Overlay) => o.create(LazyModalFormAsset, { destroyOnClose: true }),
  assetValue: (o: Overlay) =>
    o.create(LazyModalFormAssetValue, { destroyOnClose: true }),
  investmentBuy: (o: Overlay) =>
    o.create(LazyModalFormInvestmentBuy, { destroyOnClose: true }),
  portfolio: (o: Overlay) =>
    o.create(LazyModalFormPortfolio, { destroyOnClose: true }),
  portfolioSection: (o: Overlay) =>
    o.create(LazyModalFormPortfolioSection, { destroyOnClose: true }),
  portfolioItem: (o: Overlay) =>
    o.create(LazyModalFormPortfolioItem, { destroyOnClose: true }),
  depositSimulator: (o: Overlay) =>
    o.create(LazyPortfoliosDepositSimulatorModal, { destroyOnClose: true }),
  confirm: (o: Overlay) =>
    o.create(LazyUiConfirmModal, { destroyOnClose: true }),
  debtors: (o: Overlay) =>
    o.create(LazyDashboardDebtorsModal, { destroyOnClose: true }),
  categoryStats: (o: Overlay) =>
    o.create(LazyDashboardCategoryStatsModal, { destroyOnClose: true }),
}

export const useModals = () => {
  const overlay = useOverlay()

  const get = <K extends keyof typeof factories>(key: K) =>
    factories[key](overlay) as ReturnType<(typeof factories)[K]>

  type PropsOf<K extends keyof typeof factories> = Parameters<
    ReturnType<(typeof factories)[K]>['open']
  >[0]

  return {
    openAccount: (props: PropsOf<'account'>) => get('account').open(props),
    openAccountDelete: (props: PropsOf<'accountDelete'>) =>
      get('accountDelete').open(props),
    openAccountReconcile: (props: PropsOf<'accountReconcile'>) =>
      get('accountReconcile').open(props),
    openAssetDelete: (props: PropsOf<'assetDelete'>) =>
      get('assetDelete').open(props),
    openBank: (props: PropsOf<'bank'>) => get('bank').open(props),
    openCategory: (props: PropsOf<'category'>) => get('category').open(props),
    openCategoryDelete: (props: PropsOf<'categoryDelete'>) =>
      get('categoryDelete').open(props),
    openTransaction: (props: PropsOf<'transaction'> = { row: null }) =>
      get('transaction').open(props),
    openAsset: (props: PropsOf<'asset'>) => get('asset').open(props),
    openAssetValue: (props: PropsOf<'assetValue'>) =>
      get('assetValue').open(props),
    openInvestmentBuy: (props: PropsOf<'investmentBuy'> = {}) =>
      get('investmentBuy').open(props),
    openPortfolio: (props: PropsOf<'portfolio'>) =>
      get('portfolio').open(props),
    openPortfolioSection: (props: PropsOf<'portfolioSection'>) =>
      get('portfolioSection').open(props),
    openPortfolioItem: (props: PropsOf<'portfolioItem'>) =>
      get('portfolioItem').open(props),
    openDepositSimulator: (props: PropsOf<'depositSimulator'>) =>
      get('depositSimulator').open(props),
    confirm: (props: PropsOf<'confirm'>) => get('confirm').open(props),
    openDebtors: (props: PropsOf<'debtors'>) => get('debtors').open(props),
    openCategoryStats: (props: PropsOf<'categoryStats'>) =>
      get('categoryStats').open(props),

    // an opening changes in its account's form, a reconcile by reconciling again
    editTransaction: async (row: Transaction) => {
      if (row.type === TRANSACTION_TYPES.ADJUSTMENT) {
        const accountsStore = useAccountsStore()
        await accountsStore.fetchAccounts()
        const account = accountsStore.accounts.find(
          (a) => a.id === row.account?.id
        )
        if (!account) return false
        return row.isOpening
          ? get('account').open({ row: account })
          : get('accountReconcile').open({ account, row })
      }
      return row.type === TRANSACTION_TYPES.INVESTMENT_BUY ||
        row.type === TRANSACTION_TYPES.INVESTMENT_SELL
        ? get('investmentBuy').open({ preselectedAssetId: row.asset?.id, row })
        : get('transaction').open({ row })
    },

    confirmDelete: (opts: {
      title: string
      description: string
      success: string
      error: string
      url: string
      then: () => unknown
    }) =>
      get('confirm').open({
        title: opts.title,
        description: opts.description,
        successMessage: opts.success,
        errorMessage: opts.error,
        onConfirm: async () => {
          await $fetch(opts.url, { method: 'DELETE' })
          await opts.then()
        },
      }),

    addTransaction: async () => {
      if (await get('transaction').open({ row: null })) await refreshNuxtData()
    },
  }
}
