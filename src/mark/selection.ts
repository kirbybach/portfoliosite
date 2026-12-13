import { useSyncExternalStore } from 'react'
import { styles } from './styles'

import './hero-mark.css'

// Resolve the built asset URLs without waiting for the WebGL module.
const renders = import.meta.glob<string>('./renders/*.webp', { eager: true, import: 'default' })

export function logoUrl(index: number) {
  return renders[`./renders/kb-${styles[index].id}.webp`]
}

// Keep the style while navigating within this tab, resetting on reload.
let current = 0
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function selectStyle(index: number) {
  current = index
  listeners.forEach(listener => listener())
}

export function useMark() {
  const index = useSyncExternalStore(subscribe, () => current)
  return {
    index,
    name: styles[index].name,
    logo: logoUrl(index),
    poster: renders[`./renders/name-${styles[index].id}.webp`],
  }
}
