<script setup lang="ts">
import { computed, reactive, watch } from 'vue'
import { BaseButton, BaseInput, BaseModal, BaseSelect, BaseTextarea } from '@/components/ui'
import { HARVEST_HELP, HARVEST_QUALITY, toOptions } from '@/constants/labels'
import { useAsyncAction } from '@/composables/useAsyncAction'
import type { Crop, Harvest, HarvestQuality } from '@/models'
import { cropService, harvestService } from '@/services'
import { formatKg, fromDateInput, toDateInput } from '@/utils/format'

const props = defineProps<{ crops: Crop[]; harvest?: Harvest | null }>()
const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ saved: [harvest: Harvest] }>()

const today = () => new Date().toISOString().slice(0, 10)
const form = reactive({
  cropId: '',
  harvestedAt: today(),
  quantityKg: '' as number | '',
  quality: 'medium' as HarvestQuality,
  notes: '',
})
const { pending, run } = useAsyncAction()

watch(open, (value) => {
  if (!value) return
  const h = props.harvest
  Object.assign(form, {
    cropId: h?.crop.id ?? '',
    harvestedAt: h ? toDateInput(h.harvestedAt) : today(),
    quantityKg: h?.quantityKg ?? '',
    quality: h?.quality ?? 'medium',
    notes: h?.notes ?? '',
  })
})

/** Kilos ya usados en jornadas: la cantidad editada no puede ser menor. */
const usedKg = computed(() => (props.harvest ? Number((props.harvest.quantityKg - props.harvest.availableKg).toFixed(2)) : 0))

const cropOptions = computed(() =>
  props.crops
    .filter((crop) => crop.status !== 'lost')
    .map((crop) => ({ value: crop.id, label: `${cropService.label(crop)} — ${crop.plot.name}` })),
)

async function submit() {
  if (typeof form.quantityKg !== 'number') return
  const payload = {
    harvestedAt: fromDateInput(form.harvestedAt),
    quantityKg: form.quantityKg as number,
    quality: form.quality,
    notes: form.notes.trim() || undefined,
  }
  const saved = await run(
    () =>
      props.harvest
        ? harvestService.update(props.harvest.id, payload)
        : harvestService.create({ ...payload, cropId: form.cropId }),
    props.harvest ? 'Cosecha actualizada' : 'Cosecha registrada',
  )
  if (saved) {
    emit('saved', saved)
    open.value = false
  }
}
</script>

<template>
  <BaseModal
    v-model:open="open"
    :title="harvest ? 'Editar cosecha' : 'Registrar cosecha'"
    description="Los kilos quedarán disponibles para las jornadas de entrega."
  >
    <form id="harvest-form" class="stack" @submit.prevent="submit">
      <BaseSelect v-if="!harvest" v-model="form.cropId" label="Cultivo" :options="cropOptions" placeholder="Selecciona…" required />
      <p v-else class="faint">
        {{ harvest.crop.species }} — {{ harvest.plot.name }}
        <template v-if="usedKg"> · ya se usaron {{ formatKg(usedKg) }} en jornadas</template>
      </p>
      <div class="grid grid--2">
        <BaseInput v-model="form.harvestedAt" label="Fecha" type="date" required />
        <BaseInput v-model="form.quantityKg" label="Cantidad (kg)" type="number" :min="Math.max(usedKg, 0.1)" step="0.01" required :info="HARVEST_HELP.quantity" />
        <BaseSelect v-model="form.quality" label="Calidad" :options="toOptions(HARVEST_QUALITY)" :info="HARVEST_HELP.quality" />
      </div>
      <BaseTextarea v-model="form.notes" label="Notas" :rows="2" />
    </form>
    <template #footer>
      <BaseButton variant="ghost" @click="open = false">Cancelar</BaseButton>
      <BaseButton type="submit" form="harvest-form" :loading="pending" icon="check">{{ harvest ? 'Guardar' : 'Registrar' }}</BaseButton>
    </template>
  </BaseModal>
</template>
