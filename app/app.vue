<script setup>
import { pl } from '@nuxt/ui/locale'

const appName = 'MyMoney'
const description = 'Aplikacja do zarządzania finansami osobistymi.'

useHead({
  htmlAttrs: { lang: 'pl' },
  titleTemplate: (title) => (title ? `${title} | ${appName}` : appName),
  description,
  ogTitle: appName,
  ogDescription: description,
})
</script>

<template>
  <UApp :locale="pl">
    <NuxtLayout>
      <NuxtLoadingIndicator />
      <NuxtRouteAnnouncer />
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
