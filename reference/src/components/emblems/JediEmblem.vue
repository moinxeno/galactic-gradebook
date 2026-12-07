<script setup lang="ts">
/**
 * A rising wing - calm and ascent.
 *
 * A drawing of our own, not a downloaded logo: `currentColor` lets the crest
 * inherit the text color, it scales without loss and needs no network.
 */
</script>

<template>
  <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <!-- Blade -->
    <path d="M32 6 L32 44" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" />
    <!-- Wings -->
    <path
      d="M32 20 C22 24 16 32 14 42 C20 36 26 32 32 31 C38 32 44 36 50 42 C48 32 42 24 32 20 Z"
      fill="currentColor"
      opacity="0.85"
    />
    <!-- Base ring -->
    <circle cx="32" cy="49" r="6" stroke="currentColor" stroke-width="3" />
  </svg>
</template>
