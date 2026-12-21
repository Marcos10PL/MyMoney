export const useUiStore = defineStore('ui', () => {
  const hideAmounts = usePreferencesStore().usePreference('hideAmounts', false)

  const toggleHideAmounts = () => {
    hideAmounts.value = !hideAmounts.value
  }

  const commandPaletteOpen = ref(false)

  return {
    hideAmounts,
    toggleHideAmounts,
    commandPaletteOpen,
  }
})
