<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import BaseField from './BaseField.vue'

/**
 * Campo de texto con lista desplegable: se puede elegir una opción o escribir un valor nuevo.
 * Abre la lista al hacer clic o enfocar, filtra mientras se escribe (sin importar mayúsculas ni tildes)
 * y se maneja con teclado (↑ ↓ Enter Esc).
 */
const props = defineProps<{
  options: string[]
  label?: string
  hint?: string
  info?: string
  error?: string
  required?: boolean
  placeholder?: string
  /** Texto de la opción para agregar lo escrito cuando no existe. */
  createLabel?: (value: string) => string
}>()

const model = defineModel<string>({ default: '' })
const id = useId()
const listId = `${id}-list`
const open = ref(false)
const active = ref(-1)
const input = ref<HTMLInputElement | null>(null)

const norm = (v: string) => v.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim()
const exact = computed(() => props.options.some((o) => norm(o) === norm(model.value)))

// Si lo escrito coincide con una opción se muestran todas (para poder cambiarla); si no, se filtra
const filtered = computed(() => {
  const q = norm(model.value)
  if (!q || exact.value) return props.options
  return props.options.filter((o) => norm(o).includes(q))
})
const showCreate = computed(() => !!props.createLabel && norm(model.value).length >= 2 && !exact.value)

watch(filtered, () => (active.value = -1))

function show() {
  open.value = true
}
function hide() {
  open.value = false
  active.value = -1
}
function choose(value: string) {
  model.value = value
  hide()
}
function toggle() {
  if (open.value) return hide()
  input.value?.focus()
  show()
}

function onKeydown(event: KeyboardEvent) {
  const max = filtered.value.length - 1
  if (event.key === 'ArrowDown') {
    event.preventDefault()
    if (!open.value) return show()
    active.value = active.value >= max ? 0 : active.value + 1
  } else if (event.key === 'ArrowUp') {
    event.preventDefault()
    if (!open.value) return show()
    active.value = active.value <= 0 ? max : active.value - 1
  } else if (event.key === 'Enter' && open.value && active.value >= 0) {
    event.preventDefault()
    choose(filtered.value[active.value]!)
  } else if (event.key === 'Escape' && open.value) {
    event.stopPropagation()
    hide()
  }
}
</script>

<template>
  <BaseField :label="label" :hint="hint" :info="info" :error="error" :required="required" :for="id">
    <div class="combo">
      <input
        :id="id"
        ref="input"
        v-model="model"
        class="control combo__input"
        type="text"
        role="combobox"
        autocomplete="off"
        :placeholder="placeholder"
        :required="required"
        :aria-expanded="open"
        :aria-controls="listId"
        :aria-activedescendant="active >= 0 ? `${listId}-${active}` : undefined"
        :aria-invalid="!!error"
        @focus="show"
        @click="show"
        @input="show"
        @blur="hide"
        @keydown="onKeydown"
      />
      <button
        type="button"
        class="combo__toggle"
        tabindex="-1"
        :aria-label="open ? 'Cerrar lista' : 'Abrir lista'"
        @mousedown.prevent="toggle"
      >
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" :class="{ 'combo__chev--up': open }">
          <path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
        </svg>
      </button>
      <ul v-if="open && (filtered.length || showCreate)" :id="listId" class="combo__list" role="listbox">
        <li
          v-for="(option, i) in filtered"
          :id="`${listId}-${i}`"
          :key="option"
          role="option"
          class="combo__option"
          :class="{ 'combo__option--active': i === active, 'combo__option--selected': norm(option) === norm(model) }"
          :aria-selected="norm(option) === norm(model)"
          @mousedown.prevent="choose(option)"
        >
          {{ option }}
        </li>
        <li v-if="showCreate" class="combo__create" role="presentation" @mousedown.prevent="hide">
          {{ createLabel!(model) }}
        </li>
      </ul>
    </div>
  </BaseField>
</template>

<style scoped>
.combo {
  position: relative;
}
.combo__input {
  width: 100%;
  padding-right: var(--space-10) !important;
}
.combo__toggle {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  display: grid;
  place-items: center;
  width: 40px;
  border: 0;
  background: none;
  color: var(--ink-3);
  cursor: pointer;
}
.combo__toggle svg {
  transition: transform 0.15s ease;
}
.combo__chev--up {
  transform: rotate(180deg);
}
.combo__list {
  position: absolute;
  z-index: 30;
  top: calc(100% + 4px);
  left: 0;
  right: 0;
  max-height: 220px;
  overflow-y: auto;
  margin: 0;
  padding: var(--space-1);
  list-style: none;
  background: var(--surface);
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-sm);
  box-shadow: var(--shadow-md);
}
.combo__option {
  padding: var(--space-2) var(--space-3);
  border-radius: 8px;
  font-size: var(--text-sm);
  cursor: pointer;
}
.combo__option:hover,
.combo__option--active {
  background: var(--leaf-50);
}
.combo__option--selected {
  font-weight: 600;
  color: var(--leaf-800);
}
.combo__create {
  margin-top: var(--space-1);
  padding: var(--space-2) var(--space-3);
  border-top: 1px dashed var(--line);
  font-size: var(--text-sm);
  color: var(--ink-2);
  font-style: italic;
}
</style>
