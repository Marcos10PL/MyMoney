import {
  LazyDashboardCategoryStatsModal,
  LazyDashboardDebtorsModal,
  LazyInvestmentsDepositSimulatorModal,
  LazyInvestmentsPortfolioPieChartModal,
  LazyInvestmentsPortfolioTrendChartModal,
  LazyModalFormAccount,
  LazyModalFormAsset,
  LazyModalFormAssetValue,
  LazyModalFormBank,
  LazyModalFormCategory,
  LazyModalFormInvestmentBuy,
  LazyModalFormPortfolio,
  LazyModalFormPortfolioAsset,
  LazyModalFormTransaction,
  LazyUiConfirmModal,
} from '#components'

type Overlay = ReturnType<typeof useOverlay>

const factories = {
  account: (o: Overlay) =>
    o.create(LazyModalFormAccount, { destroyOnClose: true }),
  bank: (o: Overlay) => o.create(LazyModalFormBank, { destroyOnClose: true }),
  category: (o: Overlay) =>
    o.create(LazyModalFormCategory, { destroyOnClose: true }),
  transaction: (o: Overlay) =>
    o.create(LazyModalFormTransaction, { destroyOnClose: true }),
  asset: (o: Overlay) => o.create(LazyModalFormAsset, { destroyOnClose: true }),
  assetValue: (o: Overlay) =>
    o.create(LazyModalFormAssetValue, { destroyOnClose: true }),
  investmentBuy: (o: Overlay) =>
    o.create(LazyModalFormInvestmentBuy, { destroyOnClose: true }),
  portfolio: (o: Overlay) =>
    o.create(LazyModalFormPortfolio, { destroyOnClose: true }),
  portfolioAsset: (o: Overlay) =>
    o.create(LazyModalFormPortfolioAsset, { destroyOnClose: true }),
  portfolioPie: (o: Overlay) =>
    o.create(LazyInvestmentsPortfolioPieChartModal, { destroyOnClose: true }),
  portfolioTrend: (o: Overlay) =>
    o.create(LazyInvestmentsPortfolioTrendChartModal, { destroyOnClose: true }),
  depositSimulator: (o: Overlay) =>
    o.create(LazyInvestmentsDepositSimulatorModal, { destroyOnClose: true }),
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
    openBank: (props: PropsOf<'bank'>) => get('bank').open(props),
    openCategory: (props: PropsOf<'category'>) => get('category').open(props),
    openTransaction: (props: PropsOf<'transaction'> = { row: null }) =>
      get('transaction').open(props),
    openAsset: (props: PropsOf<'asset'>) => get('asset').open(props),
    openAssetValue: (props: PropsOf<'assetValue'>) =>
      get('assetValue').open(props),
    openInvestmentBuy: (props: PropsOf<'investmentBuy'> = {}) =>
      get('investmentBuy').open(props),
    openPortfolio: (props: PropsOf<'portfolio'>) =>
      get('portfolio').open(props),
    openPortfolioAsset: (props: PropsOf<'portfolioAsset'>) =>
      get('portfolioAsset').open(props),
    openPortfolioPie: (props: PropsOf<'portfolioPie'>) =>
      get('portfolioPie').open(props),
    openPortfolioTrend: (props: PropsOf<'portfolioTrend'>) =>
      get('portfolioTrend').open(props),
    openDepositSimulator: (props: PropsOf<'depositSimulator'>) =>
      get('depositSimulator').open(props),
    confirm: (props: PropsOf<'confirm'>) => get('confirm').open(props),
    openDebtors: (props: PropsOf<'debtors'>) => get('debtors').open(props),
    openCategoryStats: (props: PropsOf<'categoryStats'>) =>
      get('categoryStats').open(props),

    addTransaction: async () => {
      if (await get('transaction').open({ row: null })) await refreshNuxtData()
    },
  }
}
