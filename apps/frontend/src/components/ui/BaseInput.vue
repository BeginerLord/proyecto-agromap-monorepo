<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import BaseField from './BaseField.vue'
import BaseIcon from './BaseIcon.vue'

const props = defineProps<{
  label?: string
  hint?: string
  /** Texto del tooltip "i" junto a la etiqueta. */
  info?: string
  error?: string
  required?: boolean
  type?: string
  placeholder?: string
  autocomplete?: string
  min?: number | string
  max?: number | string
  step?: number | string
  /** id de un <datalist> con sugerencias (permite escribir valores nuevos). */
  list?: string
  disabled?: boolean
  /** Con type="password": muestra un botón para ver u ocultar la contraseña. */
  revealable?: boolean
}>()

const model = defineModel<string | number | null>()
const id = useId()
const revealed = ref(false)
const inputType = computed(() => (props.type === 'password' && revealed.value ? 'text' : (props.type ?? 'text')))
const canReveal = computed(() => props.revealable && props.type === 'password')
</script>

<template>
  <BaseField :label="label" :hint="hint" :info="info" :error="error" :required="required" :for="id">
    <div class="input-wrap" :class="{ 'input-wrap--reveal': canReveal }">
    <input
      :id="id"
      v-model="model"
      class="control"
      :type="inputType"
      :placeholder="placeholder"
      :required="required"
      :autocomplete="autocomplete"
      :min="min"
      :max="max"
      :step="step"
      :list="list"
      :disabled="disabled"
      :aria-invalid="!!error"
    />
    <button
      v-if="canReveal"
      type="button"
      class="input-reveal"
      :aria-label="revealed ? 'Ocultar contraseña' : 'Mostrar contraseña'"
      :title="revealed ? 'Ocultar contraseña' : 'Mostrar contraseña'"
      :aria-pressed="revealed"
      @click="revealed = !revealed"
    >
      <BaseIcon :name="revealed ? 'eye-off' : 'eye'" :size="18" />
    </button>
    </div>
  </BaseField>
</template>

<style scoped>
.input-wrap {
  position: relative;
}
.input-wrap .control {
  width: 100%;
}
.input-wrap--reveal .control {
  padding-right: 44px;
}
.input-reveal {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  display: grid;
  place-items: center;
  width: 44px;
  border: 0;
  background: none;
  color: var(--ink-3);
  cursor: pointer;
}
.input-reveal:hover,
.input-reveal:focus-visible {
  color: var(--leaf-700);
  outline: none;
}
</style>
