export const useModalForm = <Data>(
  state: object,
  {
    save,
    success,
    error,
    close,
  }: {
    save: (data: Data) => Promise<unknown>
    success: string | ((data: Data) => string)
    error: string
    close: () => void
  }
) => {
  const { showError, showSuccess } = useToasts()
  const loading = ref(false)

  const initial = ref<string | null>(null)
  onMounted(() => (initial.value = JSON.stringify(state)))
  const changed = computed(
    () => initial.value !== null && JSON.stringify(state) !== initial.value
  )

  const onSubmit = async ({ data }: { data: Data }) => {
    loading.value = true
    try {
      await save(data)
      showSuccess(typeof success === 'function' ? success(data) : success)
      close()
    } catch (e) {
      showError(errorMessage(e, error))
      loading.value = false
    }
  }

  return { loading, changed, onSubmit, formId: useId() }
}
