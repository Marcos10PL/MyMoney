export const useAccountGroups = () => {
  const accountsStore = useAccountsStore()

  return computed(() => [
    {
      items: [...accountsStore.accounts]
        .sort(
          (x, y) =>
            y.usageCount - x.usageCount ||
            (x.bank?.name ?? '\uffff').localeCompare(
              y.bank?.name ?? '\uffff',
              'pl'
            )
        )
        .map((a) => ({ value: a.id, label: a.name, hint: a.bank?.name })),
    },
  ])
}

export const useAssetGroups = () => {
  const assetsStore = useAssetsStore()

  return computed(() => [
    {
      items: [...assetsStore.assets]
        .sort((x, y) => y.currentValue - x.currentValue)
        .map((a) => ({
          value: a.id,
          label: a.name,
          hint: ASSET_TYPE_META[a.type].label,
        })),
    },
  ])
}

export const categoryOptions = (
  list: Category[],
  type: AppCategoryType | undefined,
  exceptId?: string
) =>
  list
    .filter((c) => c.type === type && c.id !== exceptId)
    .sort((x, y) => y.usageCount - x.usageCount)
    .map((c) => ({ value: c.id, label: c.name }))

type Options = Ref<{ items: { value: string }[] }[]>

export const pickAdded = async (
  groups: Options,
  add: () => Promise<boolean>
) => {
  const values = () => groups.value.flatMap((g) => g.items.map((i) => i.value))
  const before = new Set(values())
  if (!(await add())) return
  return values().find((v) => !before.has(v))
}
