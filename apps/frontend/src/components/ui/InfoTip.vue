<script setup lang="ts">
import { nextTick, ref, useId } from 'vue'

/**
 * Ícono "i" con un texto de ayuda que aparece al pasar el mouse, al enfocarlo con el teclado
 * o al tocarlo en el celular. El globo se dibuja en <body> para que no lo recorten tablas ni modales.
 */
const props = withDefaults(defineProps<{ text: string; label?: string }>(), { label: 'Más información' })

const id = useId()
const trigger = ref<HTMLButtonElement | null>(null)
const bubble = ref<HTMLDivElement | null>(null)
const open = ref(false)
const pos = ref({ top: 0, left: 0, below: false })

async function show() {
  open.value = true
  await nextTick()
  const t = trigger.value?.getBoundingClientRect()
  const b = bubble.value?.getBoundingClientRect()
  if (!t || !b) return
  const margin = 8
  const left = Math.min(Math.max(t.left + t.width / 2 - b.width / 2, margin), window.innerWidth - b.width - margin)
  const below = t.top - b.height - margin < 0
  pos.value = { left, top: below ? t.bottom + margin : t.top - b.height - margin, below }
}
const hide = () => (open.value = false)
const toggle = () => (open.value ? hide() : show())
</script>

<template>
  <button
    ref="trigger"
    type="button"
    class="infotip"
    :aria-label="props.label"
    :aria-describedby="open ? id : undefined"
    @mouseenter="show"
    @mouseleave="hide"
    @focus="show"
    @blur="hide"
    @click.stop.prevent="toggle"
    @keydown.esc="hide"
  >
    i
  </button>
  <Teleport to="body">
    <div
      v-if="open"
      :id="id"
      ref="bubble"
      role="tooltip"
      class="infotip__bubble"
      :style="{ top: `${pos.top}px`, left: `${pos.left}px` }"
    >
      {{ props.text }}
    </div>
  </Teleport>
</template>

<style scoped>
.infotip {
  display: inline-grid;
  place-items: center;
  width: 16px;
  height: 16px;
  margin-left: 6px;
  padding: 0;
  border: 1px solid var(--line-strong);
  border-radius: 50%;
  background: var(--surface);
  color: var(--ink-2);
  font: 600 10px/1 var(--font-body);
  font-style: italic;
  vertical-align: 1px;
  cursor: help;
}
.infotip:hover,
.infotip:focus-visible {
  border-color: var(--leaf-700);
  color: var(--leaf-700);
  outline: none;
}
.infotip__bubble {
  position: fixed;
  z-index: 1000;
  max-width: min(300px, calc(100vw - 16px));
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-sm);
  background: var(--ink);
  color: var(--surface);
  font-size: var(--text-xs);
  font-weight: 400;
  line-height: 1.45;
  text-transform: none;
  letter-spacing: normal;
  white-space: normal;
  box-shadow: var(--shadow-md);
  pointer-events: none;
}
</style>
