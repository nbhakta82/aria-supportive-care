import { inject } from 'vue'

export const PAGES = Symbol('aria-supportive-care')
export const useSupportive = () => inject(PAGES)
