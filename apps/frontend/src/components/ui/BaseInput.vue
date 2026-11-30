<script setup lang="ts">
import { useId } from 'vue'
import BaseField from './BaseField.vue'

defineProps<{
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
}>()

const model = defineModel<string | number | null>()
const id = useId()
</script>

<template>
  <BaseField :label="label" :hint="hint" :info="info" :error="error" :required="required" :for="id">
    <input
      :id="id"
      v-model="model"
      class="control"
      :type="type ?? 'text'"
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
  </BaseField>
</template>
