<template>
  <div
    class="flex flex-col gap-3 rounded-xl border border-default bg-muted p-4"
  >
    <div class="flex items-start gap-3">
      <UiSkeleton class="size-9 rounded-lg shrink-0" />
      <div class="flex-1">
        <UiSkeletonText class="text-sm font-medium" width="w-32" />
        <UiSkeletonText class="text-caption" width="w-20" />
      </div>
    </div>
    <slot>
      <div class="flex items-baseline justify-between gap-4">
        <UiSkeletonText class="text-caption" width="w-20" />
        <UiSkeletonText class="text-lg leading-none font-bold" width="w-24" />
      </div>
    </slot>
  </div>
</template>
