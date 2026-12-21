<script setup lang="ts">
const { disabled = false } = defineProps<{
  name: string
  label: string
  groups: {
    label?: string
    items: { value: string; label: string; hint?: string }[]
  }[]
  loading?: boolean
  disabled?: boolean
  searchPlaceholder?: string
  addLabel?: string
  emptyLabel?: string
  emptyText?: string
}>()

const emit = defineEmits<{ add: [] }>()
const model = defineModel<string | undefined>()
</script>

<template>
  <UFormField :name :label required>
    <template #hint>
      <UiAddButton
        v-if="addLabel && !disabled"
        :label="addLabel"
        class="-my-1"
        @click="emit('add')"
      />
    </template>
    <UiChipPicker
      v-model="model"
      collapsible
      class="rounded-xl border border-default bg-elevated/30 p-3"
      :groups
      :loading
      :disabled
      :search-placeholder
      :empty-text
      list-class="max-h-44"
    >
      <template v-if="emptyLabel && !disabled" #empty>
        <UiAddTile :label="emptyLabel" class="w-full" @click="emit('add')" />
      </template>
    </UiChipPicker>
  </UFormField>
</template>
