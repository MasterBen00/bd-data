<script setup lang="ts">
import { useId } from 'vue'
const gid = `bd-g-${useId()}`
</script>

<template>
  <svg viewBox="0 0 64 64" aria-hidden="true">
    <defs>
      <linearGradient :id="gid" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="#7c6cff" />
        <stop offset=".5" stop-color="#5b8cff" />
        <stop offset="1" stop-color="#22d3ee" />
      </linearGradient>
    </defs>
    <rect width="64" height="64" rx="18" :fill="`url(#${gid})`" />
    <rect x="13" y="34" width="7" height="17" rx="3.5" fill="#fff" fill-opacity=".55" />
    <rect x="24" y="27" width="7" height="24" rx="3.5" fill="#fff" fill-opacity=".7" />
    <rect x="35" y="20" width="7" height="31" rx="3.5" fill="#fff" fill-opacity=".85" />
    <circle cx="48" cy="17" r="6" fill="#f42a41" stroke="#fff" stroke-width="2.5" />
  </svg>
</template>
