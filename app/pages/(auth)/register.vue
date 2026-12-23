<script setup lang="ts">
useHead({ title: 'Rejestracja' })

definePageMeta({ layout: 'auth' })
</script>

<template>
  <div class="space-y-4">
    <h1 class="text-lg font-semibold text-highlighted">Rejestracja wkrótce</h1>
    <p class="text-sm text-muted">
      Zakładanie kont nie jest jeszcze dostępne. Aplikację można obejrzeć jako
      gość, na przykładowych danych.
    </p>
    <GuestButton />
    <p class="text-sm text-center">
      <NuxtLink
        :to="LINKS.LOGIN"
        class="text-mm-violet-light hover:text-highlighted"
      >
        Wróć do logowania
      </NuxtLink>
    </p>
  </div>
</template>
