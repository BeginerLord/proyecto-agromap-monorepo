<script setup lang="ts">
import { computed, onMounted, ref, shallowRef } from 'vue'
import HarvestFormModal from '@/components/harvests/HarvestFormModal.vue'
import { BaseBadge, BaseButton, BaseCard, BaseModal, BasePagination, EmptyState, InfoTip, PageHeader, ProgressBar } from '@/components/ui'
import { useAsyncAction } from '@/composables/useAsyncAction'
import { usePaginatedList } from '@/composables/usePaginatedList'
import { HARVEST_HELP, HARVEST_QUALITY, ROLE_GROUPS } from '@/constants'
import type { Crop, Distribution, Harvest, HarvestQuery } from '@/models'
import { cropService, distributionService, harvestService } from '@/services'
import { useAuthStore } from '@/stores/auth.store'
import { formatDate, formatKg } from '@/utils/format'

const auth = useAuthStore()
const canField = computed(() => auth.hasRole(ROLE_GROUPS.FIELD_TEAM))
const canManage = computed(() => auth.hasRole(ROLE_GROUPS.MANAGERS))
const crops = shallowRef<Crop[]>([])
const formOpen = ref(false)
const editing = ref<Harvest | null>(null)
const { run } = useAsyncAction()

// Uso de la cosecha: en qué jornadas se entregó y cuántos kilos en cada una
const usageFor = ref<Harvest | null>(null)
const usage = shallowRef<Distribution[]>([])
const usageOpen = computed({
  get: () => usageFor.value !== null,
  set: (value: boolean) => {
    if (!value) usageFor.value = null
  },
})
const usedIn = (dist: Distribution) =>
  dist.items.filter((i) => i.harvest === usageFor.value?.id).reduce((sum, i) => sum + i.quantityKg, 0)
const usedKg = (harvest: Harvest) => Number((harvest.quantityKg - harvest.availableKg).toFixed(2))

async function openUsage(harvest: Harvest) {
  usage.value = []
  usageFor.value = harvest
  usage.value = (await distributionService.list({ harvestId: harvest.id, limit: 100 })).data
}

function openForm(harvest: Harvest | null = null) {
  editing.value = harvest
  formOpen.value = true
}

async function remove(harvest: Harvest) {
  if (!confirm(`¿Eliminar la cosecha de ${harvest.crop.species} (${formatKg(harvest.quantityKg)})?`)) return
  await run(() => harvestService.remove(harvest.id), 'Cosecha eliminada')
  await load()
}

const { items, meta, loading, filters, page, load } = usePaginatedList<Harvest, HarvestQuery>(
  (query) => harvestService.list({ ...query, onlyAvailable: query.onlyAvailable || undefined }),
  { onlyAvailable: false },
)

onMounted(async () => {
  await load()
  if (canField.value) crops.value = await cropService.all()
})
</script>

<template>
  <div>
    <PageHeader eyebrow="Producción" title="Cosechas" description="Kilos cosechados, usados y disponibles para las jornadas de entrega de almuerzos.">
      <template #actions>
        <label class="toggle">
          <input v-model="filters.onlyAvailable" type="checkbox" />
          <span>Solo con disponibilidad</span>
        </label>
        <BaseButton v-if="canField" icon="plus" @click="openForm()">Registrar cosecha</BaseButton>
      </template>
    </PageHeader>

    <BaseCard padding="none">
      <EmptyState v-if="!loading && !items.length" icon="basket" title="Aún no hay cosechas registradas" />
      <div v-else class="table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Cultivo</th>
              <th>Predio</th>
              <th>Calidad<InfoTip :text="HARVEST_HELP.quality" label="Qué significa la calidad" /></th>
              <th>Cosechado<InfoTip :text="HARVEST_HELP.quantity" label="Qué significa cosechado" /></th>
              <th>Usado en jornadas<InfoTip :text="HARVEST_HELP.used" label="Qué significa usado en jornadas" /></th>
              <th style="width: 220px">Disponible<InfoTip :text="HARVEST_HELP.available" label="Qué significa disponible" /></th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="harvest in items" :key="harvest.id">
              <td>{{ formatDate(harvest.harvestedAt) }}</td>
              <td><strong>{{ harvest.crop.species }}</strong></td>
              <td class="muted">{{ harvest.plot.name }}</td>
              <td>
                <BaseBadge :tone="HARVEST_QUALITY[harvest.quality].tone">{{ HARVEST_QUALITY[harvest.quality].label }}</BaseBadge>
              </td>
              <td class="num">{{ formatKg(harvest.quantityKg) }}</td>
              <td>
                <button type="button" class="link num" @click="openUsage(harvest)">{{ formatKg(usedKg(harvest)) }}</button>
              </td>
              <td>
                <div
                  class="avail"
                  :title="`${formatKg(harvest.availableKg)} disponibles de ${formatKg(harvest.quantityKg)} (${harvestService.availableRatio(harvest)} %)`"
                >
                  <ProgressBar
                    :value="harvestService.availableRatio(harvest)"
                    tone="sun"
                    :label="`Disponible: ${harvestService.availableRatio(harvest)} %`"
                  />
                  <span class="num">{{ formatKg(harvest.availableKg) }}</span>
                </div>
              </td>
              <td class="actions">
                <BaseButton v-if="canManage" size="sm" variant="ghost" icon="edit" @click="openForm(harvest)">Editar</BaseButton>
                <BaseButton
                  v-if="canManage"
                  size="sm"
                  variant="ghost"
                  icon="trash"
                  :disabled="usedKg(harvest) > 0"
                  :title="usedKg(harvest) > 0 ? 'Ya se usó en jornadas: no se puede eliminar' : 'Eliminar cosecha'"
                  @click="remove(harvest)"
                >
                  Eliminar
                </BaseButton>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div style="padding: 0 var(--space-4) var(--space-4)"><BasePagination v-model="page" :meta="meta" /></div>
    </BaseCard>

    <HarvestFormModal v-model:open="formOpen" :crops="crops" :harvest="editing" @saved="load" />

    <BaseModal
      v-model:open="usageOpen"
      :title="usageFor ? `Uso de la cosecha de ${usageFor.crop.species}` : 'Uso de la cosecha'"
      description="Jornadas de entrega abastecidas con esta cosecha y kilos usados en cada una."
      :width="620"
    >
      <EmptyState v-if="!usage.length" icon="calendar" title="Esta cosecha aún no se ha usado en jornadas" />
      <table v-else class="table">
        <thead>
          <tr><th>Fecha</th><th>Jornada</th><th>Almuerzos entregados</th><th>Kg usados</th></tr>
        </thead>
        <tbody>
          <tr v-for="dist in usage" :key="dist.id">
            <td>{{ formatDate(dist.date) }}</td>
            <td>{{ dist.title }}</td>
            <td class="num">{{ dist.beneficiaries }}</td>
            <td class="num">{{ formatKg(usedIn(dist)) }}</td>
          </tr>
        </tbody>
      </table>
    </BaseModal>
  </div>
</template>

<style scoped>
.link {
  border: 0;
  background: none;
  padding: 0;
  color: var(--leaf-700);
  text-decoration: underline;
  cursor: pointer;
}
.actions {
  white-space: nowrap;
  text-align: right;
}
.table-wrap {
  overflow-x: auto;
}
.avail {
  display: grid;
  grid-template-columns: 1fr 70px;
  align-items: center;
  gap: var(--space-3);
  text-align: right;
}
.toggle {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--text-sm);
  color: var(--ink-2);
  cursor: pointer;
}
.toggle input {
  accent-color: var(--leaf-700);
  width: 16px;
  height: 16px;
}
</style>
