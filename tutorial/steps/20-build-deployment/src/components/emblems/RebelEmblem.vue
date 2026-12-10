<script setup lang="ts">
/** An arc reaching upward - a new start, open at the top. */
</script>

<template>
  <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <!-- Open ring, closed at the bottom -->
    <path
      d="M10 30 A22 22 0 0 0 32 56 A22 22 0 0 0 54 30"
      stroke="currentColor"
      stroke-width="4"
      stroke-linecap="round"
    />
    <!-- Rising flame -->
    <path d="M32 4 L40 30 L32 24 L24 30 Z" fill="currentColor" />
    <!-- Side flares -->
    <path d="M18 22 L24 38 L20 36 L15 30 Z" fill="currentColor" opacity="0.7" />
    <path d="M46 22 L40 38 L44 36 L49 30 Z" fill="currentColor" opacity="0.7" />
  </svg>
</template>
