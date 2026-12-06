<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { copyText } from '../lib/download'
import { lang, t } from '../lib/i18n'
import { theme as siteTheme } from '../lib/theme'

const props = defineProps<{ open: boolean; id: string; range: string; compare: string[]; title: string; revision?: string }>()
const emit = defineEmits<{ close: [] }>()

const theme = ref<'dark' | 'light'>(siteTheme.value)
const height = ref(420)
const copied = ref(false)
const dialog = ref<HTMLDialogElement>()

watch(
  () => props.open,
  (o) => {
    if (o) {
      theme.value = siteTheme.value
      dialog.value?.showModal()
    } else dialog.value?.close()
  },
)

const src = computed(() => {
  const q = new URLSearchParams({ range: props.range, theme: theme.value })
  if (props.compare.length) q.set('compare', props.compare.join(','))
  if (props.revision) q.set('revision', props.revision)
  if (lang.value === 'bn') q.set('lang', 'bn')
  return `${location.origin}/embed/${props.id}?${q}`
})
const snippet = computed(
  () =>
    `<iframe src="${src.value}" title="${props.title.replace(/"/g, '&quot;')}" width="100%" height="${height.value}" style="border:0;max-width:100%" loading="lazy"></iframe>`,
)

async function copy() {
  copied.value = await copyText(snippet.value)
  setTimeout(() => (copied.value = false), 1600)
}
</script>

<template>
  <dialog
    ref="dialog"
    class="m-auto w-[min(760px,calc(100vw-24px))] max-h-[calc(100dvh-24px)] rounded-[28px] border border-line bg-surface p-0 text-fg shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm"
    @close="emit('close')"
    @click.self="emit('close')"
  >
    <div class="flex flex-col gap-4 p-5 sm:p-6">
      <div class="flex items-start justify-between gap-4">
        <div>
          <p class="eyebrow">{{ t('embed') }}</p>
          <h2 class="font-display text-xl font-semibold">{{ t('embedTitle') }}</h2>
          <p class="mt-1 text-sm text-muted">{{ t('embedHelp') }}</p>
        </div>
        <button class="btn btn-ghost btn-sm" type="button" @click="emit('close')">{{ t('close') }}</button>
      </div>
      <div class="flex flex-wrap items-center gap-3">
        <div class="seg" role="group" :aria-label="t('theme')">
          <button type="button" :aria-pressed="theme === 'dark'" @click="theme = 'dark'">{{ t('dark') }}</button>
          <button type="button" :aria-pressed="theme === 'light'" @click="theme = 'light'">{{ t('light') }}</button>
        </div>
        <div class="seg" role="group" aria-label="Height">
          <button v-for="h in [360, 420, 520]" :key="h" type="button" :aria-pressed="height === h" @click="height = h">{{ h }}px</button>
        </div>
      </div>
      <textarea
        readonly
        class="field h-28 resize-none font-mono text-xs leading-relaxed"
        :value="snippet"
        aria-label="Embed code"
        @focus="($event.target as HTMLTextAreaElement).select()"
      />
      <div class="flex justify-end">
        <button class="btn btn-primary btn-sm" type="button" @click="copy">{{ copied ? t('copied') : t('copy') }}</button>
      </div>
      <p class="eyebrow">{{ t('preview') }}</p>
      <iframe v-if="open" :src="src" :title="title" class="w-full rounded-2xl border border-line" :style="{ height: height + 'px' }" />
    </div>
  </dialog>
</template>
