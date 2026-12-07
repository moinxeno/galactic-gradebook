<script setup lang="ts">
import { computed, ref } from 'vue'
import GradeBadge from './components/GradeBadge.vue'
import StatTile from './components/StatTile.vue'

// Every entry gets a stable identity - the prerequisite for removing one.
type Entry = { id: number; grade: number }

// A module-level counter. Real IDs come from the seed in chapter 04.
let nextId = 1
const entries = ref<Entry[]>([
  { id: nextId++, grade: 1 },
  { id: nextId++, grade: 3 },
  { id: nextId++, grade: 2 },
  { id: nextId++, grade: 5 },
  { id: nextId++, grade: 2 },
])

const grades = computed(() => entries.value.map((entry) => entry.grade))

const average = computed(() => {
  if (grades.value.length === 0) return null
  const sum = grades.value.reduce((a, b) => a + b, 0)
  return sum / grades.value.length
})

const distribution = computed(() => {
  const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
  // `?? 0`: a 9 has no slot yet. Without it, 9 would become NaN.
  for (const grade of grades.value) counts[grade] = (counts[grade] ?? 0) + 1
  return counts
})

/** The grade that occurs most often - the first one wins a tie. */
const mostCommon = computed(() => {
  let best: number | null = null
  for (const [grade, count] of Object.entries(distribution.value)) {
    if (count > 0 && (best === null || count > distribution.value[best])) best = Number(grade)
  }
  return best
})

const input = ref('')

function addGrade() {
  const value = Number(input.value)
  // Deliberately unvalidated - chapter 11 turns this into something solid.
  entries.value.push({ id: nextId++, grade: value })
  input.value = ''
}

function removeGrade(id: number) {
  entries.value = entries.value.filter((entry) => entry.id !== id)
}
</script>

<template>
  <main class="mx-auto max-w-3xl space-y-6 p-8">
    <h1 class="text-3xl font-bold text-slate-800">Galactic Gradebook</h1>

    <div class="grid gap-4 sm:grid-cols-3">
      <StatTile label="Grades" :value="String(grades.length)" />
      <StatTile label="Average" :value="average === null ? '–' : average.toFixed(1)" />
      <StatTile
        label="Most common"
        :value="mostCommon === null ? '–' : String(mostCommon)"
        hint="the first one wins a tie"
      />
    </div>

    <!-- A real <form> with @submit.prevent: only then does Enter in the field work. -->
    <form class="flex items-center gap-2" @submit.prevent="addGrade">
      <input
        v-model="input"
        type="number"
        min="1"
        max="5"
        aria-label="New grade"
        class="w-20 rounded border border-slate-300 px-2 py-1"
      />
      <button type="submit" class="rounded bg-slate-800 px-4 py-1.5 text-white hover:bg-slate-700">
        Add
      </button>
    </form>

    <ul class="flex flex-wrap gap-2">
      <!-- The key is the ID, not the index: removing from the middle stays correct. -->
      <li v-for="entry in entries" :key="entry.id">
        <GradeBadge :grade="entry.grade" @remove="removeGrade(entry.id)" />
      </li>
    </ul>

    <p v-for="(count, grade) in distribution" :key="grade" class="tabular-nums">
      {{ grade }}: {{ count }}×
    </p>
  </main>
</template>
