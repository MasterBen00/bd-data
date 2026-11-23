<script setup lang="ts">
import { t } from '../lib/i18n'
import { usePageTitle } from '../lib/title'
usePageTitle(() => t('notFound'))
</script>

<template>
  <div class="flex flex-col items-start gap-4 py-16">
    <p class="eyebrow">404</p>
    <h1 class="font-display text-4xl font-bold tracking-tight">{{ t('notFound') }}</h1>
    <RouterLink to="/" class="btn btn-ghost">{{ t('backHome') }}</RouterLink>
  </div>
</template>
