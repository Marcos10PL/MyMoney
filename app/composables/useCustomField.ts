import {
  formFieldInjectionKey,
  useFormField,
} from '@nuxt/ui/composables/useFormField'

export const useCustomField = () => {
  const field = inject(formFieldInjectionKey, undefined)
  const { emitFormChange } = useFormField()

  const aria = computed(() => {
    const f = field?.value
    if (!f) return { labelId: undefined, attrs: {} }
    const described = (['error', 'description', 'help'] as const)
      .filter((type) => f[type])
      .map((type) => `${f.ariaId}-${type}`)
    return {
      labelId: f.labelId,
      attrs: {
        'aria-invalid': f.error ? true : undefined,
        'aria-describedby': described.join(' ') || undefined,
      },
    }
  })

  return {
    aria,
    hasError: computed(() => !!field?.value.error),
    changed: emitFormChange,
  }
}
