<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { BaseButton, BaseInput, BaseModal, BaseSelect, BaseTextarea } from '@/components/ui'
import { FIELD_LOG_TYPES, toOptions } from '@/constants/labels'
import { useAsyncAction } from '@/composables/useAsyncAction'
import type { Crop, FieldLog, FieldLogType, Harvest } from '@/models'
import { cropService, fieldLogService, harvestService } from '@/services'
import { fromDateInput, toDateInput } from '@/utils/format'

const props = defineProps<{ crops: Crop[]; defaultCropId?: string; log?: FieldLog | null }>()
const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ saved: [log: FieldLog] }>()

const today = () => new Date().toISOString().slice(0, 10)
const form = reactive({ cropId: '', harvestId: '', type: 'observation' as FieldLogType, date: today(), description: '' })
const harvests = ref<Harvest[]>([])
const { pending, fieldErrors, run } = useAsyncAction()

watch(open, (value) => {
  if (!value) return
  const log = props.log
  Object.assign(form, {
    cropId: log?.crop.id ?? props.defaultCropId ?? '',
    harvestId: log?.harvest?.id ?? '',
    type: log?.type ?? 'observation',
    date: log ? toDateInput(log.date) : today(),
    description: log?.description ?? '',
  })
})

// Solo se pueden elegir cosechas del cultivo seleccionado
watch(
  () => form.cropId,
  async (cropId) => {
    harvests.value = cropId ? await harvestService.byCrop(cropId) : []
    if (form.harvestId && !harvests.value.some((h) => h.id === form.harvestId)) form.harvestId = ''
  },
)

const manualTypes = toOptions(FIELD_LOG_TYPES).filter((option) => option.value !== 'sensor_alert')

const cropOptions = computed(() =>
  props.crops.map((crop) => ({ value: crop.id, label: `${cropService.label(crop)} — ${crop.plot.name}` })),
)
const harvestOptions = computed(() => harvests.value.map((h) => ({ value: h.id, label: harvestService.label(h) })))

async function submit() {
  const payload = {
    cropId: form.cropId,
    harvestId: form.harvestId || null,
    type: form.type,
    date: fromDateInput(form.date),
    description: form.description,
  }
  const saved = await run(
    () =>
      props.log
        ? fieldLogService.update(props.log.id, payload)
        : fieldLogService.create({ ...payload, harvestId: payload.harvestId ?? undefined }),
    props.log ? 'Registro actualizado' : 'Registro agregado a la bitácora',
  )
  if (saved) {
    emit('saved', saved)
    open.value = false
  }
}
</script>

<template>
  <BaseModal v-model:open="open" :title="log ? 'Editar registro de bitácora' : 'Nuevo registro de bitácora'" :width="560">
    <form id="log-form" class="stack" @submit.prevent="submit">
      <BaseSelect v-model="form.cropId" label="Cultivo" :options="cropOptions" placeholder="Selecciona…" required />
      <BaseSelect
        v-model="form.harvestId"
        label="Cosecha (opcional)"
        :options="harvestOptions"
        :placeholder="harvestOptions.length ? 'Sin cosecha asociada' : 'Este cultivo aún no tiene cosechas'"
        :disabled="!form.cropId || !harvestOptions.length"
      />
      <div class="grid grid--2">
        <BaseSelect v-model="form.type" label="Actividad" :options="manualTypes" />
        <BaseInput v-model="form.date" label="Fecha" type="date" required />
      </div>
      <BaseTextarea
        v-model="form.description"
        label="Descripción"
        placeholder="¿Qué se hizo u observó en campo?"
        required
        :error="fieldErrors.description"
      />
    </form>
    <template #footer>
      <BaseButton variant="ghost" @click="open = false">Cancelar</BaseButton>
      <BaseButton type="submit" form="log-form" :loading="pending" icon="check">Guardar</BaseButton>
    </template>
  </BaseModal>
</template>
