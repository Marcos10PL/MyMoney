const ERROR_MESSAGES: Partial<Record<ErrorCode, string>> = {
  INVALID_CREDENTIALS: 'Nieprawidłowy login lub hasło',
  BANK_NAME_TAKEN: 'Instytucja finansowa o takiej nazwie już istnieje',
  CATEGORY_NAME_TAKEN: 'Kategoria o takiej nazwie już istnieje',
  CATEGORY_HAS_TRANSACTIONS:
    'Kategoria ma transakcje, wymagane jest ich przeniesienie lub usunięcie',
  CATEGORY_MOVE_TARGET_INVALID:
    'Przeniesienie możliwe tylko do innej kategorii tego samego typu',
  CATEGORY_TYPE_MISMATCH: 'Kategoria nie pasuje do typu transakcji',
  ACCOUNT_HAS_TRANSFERS: 'Konto ma przelewy z innymi kontami',
  TRANSFER_TYPE_LOCKED: 'Typu przelewu nie można zmienić',
  TRANSFER_EDIT_OUTGOING:
    'Przelew można edytować tylko od strony konta źródłowego',
  LOAN_NOT_FOUND: 'Nie znaleziono pożyczki, której dotyczy zwrot',
  SNAPSHOT_DATE_TAKEN: 'W tym dniu odnotowano już wycenę',
  ITEM_ALREADY_IN_PORTFOLIO: 'Ta pozycja jest już w portfelu',
  ITEM_WHOLE_TAKEN: 'Cała nieprzydzielona część należy już do innego portfela',
  ITEM_EXCEEDS_HOLDING: 'Przekroczono dostępną kwotę',
  ITEM_GAIN_WEIGHT_EXCEEDED: 'Przekroczono dostępny udział w zysku',
  CONCURRENT_EDIT: 'Dane zmieniono w międzyczasie, należy spróbować ponownie',
}

const LIMIT_NAMES: Record<LimitResource, string> = {
  transactions: 'transakcji',
  accounts: 'kont',
  banks: 'instytucji',
  categories: 'kategorii',
  assets: 'aktywów',
  snapshotsPerAsset: 'wycen tego aktywa',
  portfolios: 'portfeli',
  sectionsPerPortfolio: 'grup w portfelu',
  itemsPerPortfolio: 'pozycji w portfelu',
}

const errorData = (error: unknown) =>
  (error as { data?: { data?: Partial<ApiErrorData> } })?.data?.data

const PARAM_MESSAGES: Partial<
  Record<ErrorCode, (params: ApiErrorData['params']) => string | undefined>
> = {
  LIMIT_REACHED: (params) => {
    const name = LIMIT_NAMES[params?.resource as LimitResource]
    return name && `Osiągnięto limit ${name}: ${params?.max}`
  },
  LOAN_RETURN_EXCEEDED: (params) =>
    `Zwrot przekracza pozostałą kwotę pożyczki: ${formatCurrency(Number(params?.remaining))}`,
  LOAN_BELOW_RETURNED: (params) =>
    `Pożyczka nie może być mniejsza niż zwrócona kwota: ${formatCurrency(Number(params?.returned))}`,
}

export const errorMessage = (error: unknown, fallback: string) => {
  const { code, params } = errorData(error) ?? {}
  if (!code) return fallback
  return PARAM_MESSAGES[code]?.(params) || ERROR_MESSAGES[code] || fallback
}
