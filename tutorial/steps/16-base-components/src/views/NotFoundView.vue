<script setup lang="ts">
import { RouterLink } from 'vue-router'
import BaseCard from '@/components/base/BaseCard.vue'
import EmptyState from '@/components/base/EmptyState.vue'
</script>

<template>
  <BaseCard>
    <EmptyState title="Page not found" description="There is nothing at this address.">
      <RouterLink :to="{ name: 'home' }" class="text-sm font-medium text-sky-700 hover:underline">
        Go to start
      </RouterLink>
    </EmptyState>
  </BaseCard>
</template>
