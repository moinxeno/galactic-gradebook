import { ref } from 'vue'

/**
 * Module state: exists exactly ONCE for the whole app, because the `ref`
 * sits outside a function. Every file that imports it sees the same value.
 * A stand-in until chapter 08.
 */
export const isAuthenticated = ref(false)
