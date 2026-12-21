export const usePreferencesStore = defineStore('preferences', () => {
  const preferences = ref<UserPreferences>({})

  const fetch = useRequestFetch()

  const load = async () => {
    const res = await fetch<APIResponse<UserPreferences>>('/api/preferences')
    preferences.value = res.data
  }

  const set = <K extends keyof UserPreferences>(
    key: K,
    value: UserPreferences[K]
  ) => {
    if (preferences.value[key] === value) return
    preferences.value = { ...preferences.value, [key]: value }
    $fetch('/api/preferences', {
      method: 'PATCH',
      body: { [key]: value },
    }).catch(() => {}) // logged by the fetch plugin
  }

  const usePreference = <K extends keyof UserPreferences>(
    key: K,
    fallback: NonNullable<UserPreferences[K]>
  ) =>
    computed<NonNullable<UserPreferences[K]>>({
      get: () => preferences.value[key] ?? fallback,
      set: (value) => set(key, value),
    })

  return { preferences, load, set, usePreference }
})
