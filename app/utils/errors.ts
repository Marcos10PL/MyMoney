const ERROR_MESSAGES: Partial<Record<ErrorCode, string>> = {
  INVALID_CREDENTIALS: 'Nieprawidłowy login lub hasło',
  BANK_NAME_TAKEN: 'Instytucja finansowa o takiej nazwie już istnieje',
  CATEGORY_NAME_TAKEN: 'Kategoria o takiej nazwie już istnieje',
  CATEGORY_HAS_TRANSACTIONS:
    'Kategoria ma transakcje. Wymagany wybór kategorii, do której zostaną przeniesione',
  CATEGORY_MOVE_TARGET_INVALID:
    'Przeniesienie możliwe tylko do innej kategorii tego samego typu',
  CATEGORY_TYPE_MISMATCH: 'Kategoria nie pasuje do typu transakcji',
  ACCOUNT_HAS_TRANSFERS: 'Konto ma przelewy z innymi kontami',
  TRANSFER_TYPE_LOCKED: 'Typu przelewu nie można zmienić',
  TRANSFER_EDIT_OUTGOING:
    'Przelew można edytować tylko od strony konta źródłowego',
  LOAN_NOT_FOUND: 'Nie znaleziono pożyczki, której dotyczy zwrot',
  SNAPSHOT_DATE_TAKEN: 'W tym dniu jest już pomiar wartości',
  ITEM_ALREADY_IN_PORTFOLIO: 'Ta pozycja jest już w portfelu',
  ITEM_WHOLE_TAKEN: 'Cała nieprzydzielona część należy już do innego portfela',
  ITEM_EXCEEDS_HOLDING: 'Przekroczono dostępną kwotę',
  ITEM_GAIN_WEIGHT_EXCEEDED: 'Przekroczono dostępny udział w zysku',
}

const errorCode = (error: unknown): ErrorCode | undefined =>
  (error as { data?: { data?: Partial<ApiErrorData> } })?.data?.data?.code

export const errorMessage = (error: unknown, fallback: string) => {
  const code = errorCode(error)
  return (code && ERROR_MESSAGES[code]) || fallback
}
