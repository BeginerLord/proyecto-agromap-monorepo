<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { BaseButton, BaseIcon, BaseInput, BaseModal, BaseTextarea, EmptyState } from '@/components/ui'
import { useAsyncAction } from '@/composables/useAsyncAction'
import type { Distribution, Harvest } from '@/models'
import { distributionService, harvestService } from '@/services'
import { formatKg, formatShortDate, fromDateInput, toDateInput } from '@/utils/format'

const props = defineProps<{ distribution?: Distribution | null }>()
const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ saved: [distribution: Distribution] }>()

const harvests = ref<Harvest[]>([])
const quantities = reactive<Record<string, number | ''>>({})
const form = reactive({ date: distributionService.today(), title: '', beneficiaries: '' as number | '', notes: '' })
const { pending, run } = useAsyncAction()

/** Kilos que esta jornada ya tiene de cada cosecha (al editar vuelven a estar disponibles). */
const ownKg = computed<Record<string, number>>(() => {
  const map: Record<string, number> = {}
  for (const item of props.distribution?.items ?? []) map[item.harvest] = (map[item.harvest] ?? 0) + item.quantityKg
  return map
})
const maxFor = (harvest: Harvest) => Number((harvest.availableKg + (ownKg.value[harvest.id] ?? 0)).toFixed(2))

/** Una cosecha solo puede abastecer jornadas del mismo día o posteriores. */
const isLater = (harvest: Harvest) => !!form.date && toDateInput(harvest.harvestedAt) > form.date

watch(open, async (value) => {
  if (!value) return
  const d = props.distribution
  Object.assign(form, {
    date: d ? toDateInput(d.date) : distributionService.today(),
    title: d?.title ?? '',
    beneficiaries: d?.beneficiaries ?? '',
    notes: d?.notes ?? '',
  })
  for (const key of Object.keys(quantities)) delete quantities[key]

  const available = await harvestService.available()
  // Al editar, también se listan las cosechas ya usadas aunque se hayan agotado
  const missing = Object.keys(ownKg.value).filter((id) => !available.some((h) => h.id === id))
  const used = await Promise.all(missing.map((id) => harvestService.get(id).catch(() => null)))
  harvests.value = [...available, ...used.filter((h): h is Harvest => h !== null)]
  for (const [id, kg] of Object.entries(ownKg.value)) quantities[id] = kg
})

const items = computed(() =>
  Object.entries(quantities)
    .filter(([, qty]) => typeof qty === 'number' && qty > 0)
    .map(([harvestId, qty]) => ({ harvestId, quantityKg: qty as number })),
)
const totalKg = computed(() => items.value.reduce((sum, item) => sum + item.quantityKg, 0))

async function submit() {
  const payload = {
    date: fromDateInput(form.date)!,
    title: form.title.trim() || undefined,
    items: items.value,
    beneficiaries: typeof form.beneficiaries === 'number' ? form.beneficiaries : 0,
    notes: form.notes.trim() || undefined,
  }
  const saved = await run(
    () => (props.distribution ? distributionService.update(props.distribution.id, payload) : distributionService.create(payload)),
    props.distribution ? 'Jornada de entrega actualizada' : 'Jornada de entrega registrada',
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
    :title="distribution ? 'Editar jornada de entrega' : 'Registrar jornada de entrega'"
    description="Indica cuántos almuerzos se entregaron y cuántos kilos de cada cosecha se usaron en la jornada."
    :width="680"
  >
    <form id="dist-form" class="stack" @submit.prevent="submit">
      <div class="grid grid--3">
        <BaseInput v-model="form.date" label="Fecha de la jornada" type="date" required />
        <BaseInput v-model="form.beneficiaries" label="Almuerzos entregados" type="number" min="0" required />
        <BaseInput v-model="form.title" label="Título (opcional)" />
      </div>

      <div class="items">
        <span class="eyebrow">Cosechas que abastecieron la jornada</span>
        <EmptyState
          v-if="!harvests.length"
          icon="basket"
          title="No hay kilos disponibles"
          description="Puedes guardar la jornada sin cosechas si se abasteció con otras fuentes."
        />
        <div v-for="harvest in harvests" :key="harvest.id" class="item" :class="{ 'item--off': isLater(harvest) }">
          <span class="item__icon"><BaseIcon name="basket" :size="16" /></span>
          <div class="item__meta">
            <strong>{{ harvest.crop.species }}</strong>
            <span class="faint">
              {{ harvest.plot.name }} · {{ formatShortDate(harvest.harvestedAt) }} · disp. {{ formatKg(maxFor(harvest)) }}
              <template v-if="isLater(harvest)"> · posterior a la jornada</template>
            </span>
          </div>
          <input
            v-model.number="quantities[harvest.id]"
            class="item__qty"
            type="number"
            min="0"
            step="0.01"
            :max="maxFor(harvest)"
            :disabled="isLater(harvest) && !quantities[harvest.id]"
            placeholder="0 kg"
            :aria-label="`Kilos de ${harvest.crop.species}`"
          />
        </div>
      </div>

      <BaseTextarea v-model="form.notes" label="Notas" :rows="2" />
    </form>
    <template #footer>
      <span class="total num">Total: <strong>{{ formatKg(totalKg) }}</strong></span>
      <BaseButton variant="ghost" @click="open = false">Cancelar</BaseButton>
      <BaseButton type="submit" form="dist-form" :loading="pending" icon="check">
        {{ distribution ? 'Guardar cambios' : 'Registrar jornada' }}
      </BaseButton>
    </template>
  </BaseModal>
</template>

<style scoped>
.items {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}
.item {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3);
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
}
.item--off {
  opacity: 0.55;
}
.item__icon {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: var(--radius-leaf-sm);
  background: var(--sun-100);
  color: var(--sun-700);
}
.item__meta {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
}
.item__qty {
  width: 96px;
  height: 38px;
  padding: 0 var(--space-3);
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-sm);
  text-align: right;
}
.total {
  margin-right: auto;
  align-self: center;
  font-size: var(--text-sm);
}
</style>
