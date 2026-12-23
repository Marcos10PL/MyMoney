<template>
  <div
    class="flex flex-col gap-4 rounded-xl border border-default bg-muted p-5"
  >
    <div>
      <UiSkeletonText class="font-semibold" width="w-40" />
      <UiSkeletonText class="text-caption" width="w-24" />
    </div>
    <div>
      <UiSkeletonText class="text-2xl font-bold" width="w-36" />
      <UiSkeletonText class="text-base" width="w-24" />
    </div>
    <UiSkeleton class="w-full h-28 rounded-lg" />
    <PortfoliosStructureBar loading />
  </div>
</template>
