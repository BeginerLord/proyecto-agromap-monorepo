<script setup lang="ts">
import { onMounted, ref, shallowRef } from 'vue'
import FieldLogFormModal from '@/components/field-logs/FieldLogFormModal.vue'
import FieldLogList from '@/components/field-logs/FieldLogList.vue'
import { BaseButton, BaseCard, BasePagination, BaseSelect, EmptyState, PageHeader, SearchInput } from '@/components/ui'
import { useAsyncAction } from '@/composables/useAsyncAction'
import { usePaginatedList } from '@/composables/usePaginatedList'
import { FIELD_LOG_TYPES, ROLES, SENSORS_ENABLED, toOptions } from '@/constants'
import type { Crop, FieldLog, FieldLogQuery, FieldLogSource, FieldLogType } from '@/models'
import { cropService, fieldLogService } from '@/services'
import { useAuthStore } from '@/stores/auth.store'

const auth = useAuthStore()
const crops = shallowRef<Crop[]>([])
const formOpen = ref(false)
const editing = ref<FieldLog | null>(null)
const { run } = useAsyncAction()

const { items, meta, loading, filters, page, load } = usePaginatedList<FieldLog, FieldLogQuery>(
  (query) => fieldLogService.list({ ...query, type: query.type || undefined, source: query.source || undefined }),
  { search: '', type: '' as FieldLogType, source: '' as FieldLogSource },
)

// El backend solo permite editar/eliminar al autor o al administrador; las alertas de sensor no se editan
const canRemove = (log: FieldLog) =>
  (!!log.author && log.author.id === auth.user?.id) || auth.hasRole([ROLES.ADMIN])
const canEdit = (log: FieldLog) => log.source !== 'sensor' && canRemove(log)

function openForm(log: FieldLog | null = null) {
  editing.value = log
  formOpen.value = true
}
const typeOptions = toOptions(FIELD_LOG_TYPES).filter((option) => SENSORS_ENABLED || option.value !== 'sensor_alert')
const sourceOptions = [
  { value: 'manual', label: 'Registradas por el equipo' },
  { value: 'sensor', label: 'Alertas de sensores' },
]

async function remove(log: FieldLog) {
  if (!confirm('¿Eliminar este registro?')) return
  await run(() => fieldLogService.remove(log.id), 'Registro eliminado')
  await load()
}

onMounted(async () => {
  await load()
  crops.value = await cropService.all()
})
</script>

<template>
  <div>
    <PageHeader
      eyebrow="Fase III · Seguimiento"
      title="Bitácora de campo"
      :description="
        SENSORS_ENABLED
          ? 'Riegos, fertilizaciones, controles fitosanitarios y observaciones de cada cultivo. Las lecturas de sensores fuera de rango se registran aquí automáticamente.'
          : 'Riegos, fertilizaciones, controles fitosanitarios y observaciones de cada cultivo.'
      "
    >
      <template #actions>
        <BaseButton icon="plus" @click="openForm()">Nuevo registro</BaseButton>
      </template>
    </PageHeader>

    <BaseCard class="about">
      <p>
        <strong>¿Qué es la bitácora?</strong> Es el diario de campo del proyecto: aquí se anota, con fecha y responsable,
        cada actividad u observación sobre un cultivo (siembra, riego, abono, control de plagas, cosecha…). Cada registro
        puede ligarse, si se quiere, a una cosecha concreta, para saber qué se hizo con ella y dejar su trazabilidad.
      </p>
    </BaseCard>

    <BaseCard>
      <div class="filters">
        <SearchInput v-model="filters.search" placeholder="Buscar en descripciones" />
        <BaseSelect v-model="filters.type" :options="typeOptions" placeholder="Todas las actividades" />
        <BaseSelect v-if="SENSORS_ENABLED" v-model="filters.source" :options="sourceOptions" placeholder="Todos los orígenes" />
      </div>
      <EmptyState v-if="!loading && !items.length" icon="notebook" title="Sin registros" description="Agrega la primera actividad de campo." />
      <FieldLogList v-else :logs="items" :removable="canRemove" :editable="canEdit" @remove="remove" @edit="openForm" />
      <BasePagination v-model="page" :meta="meta" />
    </BaseCard>

    <FieldLogFormModal v-model:open="formOpen" :crops="crops" :log="editing" @saved="load" />
  </div>
</template>

<style scoped>
.about {
  margin-bottom: var(--space-6);
  font-size: var(--text-sm);
  color: var(--ink-2);
}
.filters {
  display: grid;
  grid-template-columns: minmax(240px, 1.5fr) repeat(2, minmax(180px, 1fr));
  gap: var(--space-3);
  margin-bottom: var(--space-6);
}
@media (max-width: 760px) {
  .filters {
    grid-template-columns: 1fr;
  }
}
</style>
