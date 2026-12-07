<script setup lang="ts">
import { computed, ref, watch } from 'vue'

// Hardcoded. Where the numbers really come from is chapter 04.
const grades = ref([1, 3, 2, 5, 2, 4, 3, 2])

// Derived values are computed, never stored: they follow `grades` on their own.
const average = computed(() => {
  if (grades.value.length === 0) return null
  const sum = grades.value.reduce((a, b) => a + b, 0)
  return sum / grades.value.length
})

const distribution = computed(() => {
  const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
  for (const grade of grades.value) counts[grade] += 1
  return counts
})

function addThree() {
  grades.value.push(3)
}

// Not needed by the app - it is here so you see once when a watcher fires.
watch(
  () => grades.value.length,
  (count, previous) => {
    console.log(`grades: ${previous} -> ${count}`)
  },
)
</script>

<template>
  <main class="mx-auto max-w-3xl space-y-6 p-8">
    <h1 class="text-3xl font-bold text-slate-800">Galactic Gradebook</h1>

    <p class="text-lg">
      Average:
      <strong class="tabular-nums">{{ average === null ? '–' : average.toFixed(1) }}</strong>
      <span class="text-slate-500">({{ grades.length }} grades)</span>
    </p>

    <ul class="flex flex-wrap gap-2">
      <li v-for="(grade, index) in grades" :key="index">Grade {{ grade }}</li>
    </ul>

    <p v-for="(count, grade) in distribution" :key="grade" class="tabular-nums">
      {{ grade }}: {{ count }}×
    </p>

    <button
      type="button"
      class="rounded bg-slate-800 px-4 py-2 text-white hover:bg-slate-700"
      @click="addThree"
    >
      Add a 3
    </button>
  </main>
</template>
