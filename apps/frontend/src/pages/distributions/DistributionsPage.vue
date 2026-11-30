<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import DistributionFormModal from '@/components/distributions/DistributionFormModal.vue'
import MediaManager from '@/components/media/MediaManager.vue'
import { BaseButton, BaseCard, BaseIcon, BaseModal, BasePagination, EmptyState, PageHeader } from '@/components/ui'
import { useAsyncAction } from '@/composables/useAsyncAction'
import { usePaginatedList } from '@/composables/usePaginatedList'
import { PERMISSIONS, ROLE_GROUPS } from '@/constants'
import type { Distribution, DistributionQuery } from '@/models'
import { distributionService } from '@/services'
import { useAuthStore } from '@/stores/auth.store'
import { formatDate, formatKg } from '@/utils/format'

const auth = useAuthStore()
// Editar: administrador e ingeniero agrónomo · Eliminar: administrador o quien tenga el permiso (igual que el backend)
const canManage = computed(() => auth.hasRole(ROLE_GROUPS.MANAGERS))
const canDelete = computed(() => auth.can(PERMISSIONS.DISTRIBUTIONS_DELETE))
const canField = computed(() => auth.hasRole(ROLE_GROUPS.FIELD_TEAM))
const photosFor = ref<Distribution | null>(null)
const photosOpen = computed({
  get: () => photosFor.value !== null,
  set: (value: boolean) => {
    if (!value) photosFor.value = null
  },
})
const formOpen = ref(false)
const editing = ref<Distribution | null>(null)
const { run } = useAsyncAction()

const { items, meta, loading, page, load } = usePaginatedList<Distribution, DistributionQuery>(
  (query) => distributionService.list(query),
  {},
)

function openForm(distribution: Distribution | null = null) {
  editing.value = distribution
  formOpen.value = true
}

async function remove(distribution: Distribution) {
  const message =
    `¿Eliminar la jornada "${distribution.title}" del ${formatDate(distribution.date)}?\n\n` +
    'Los kilos usados volverán a estar disponibles en sus cosechas. Esta acción no se puede deshacer.'
  if (!confirm(message)) return
  await run(() => distributionService.remove(distribution.id), 'Jornada de entrega eliminada')
  await load()
}

onMounted(load)
</script>

<template>
  <div>
    <PageHeader
      eyebrow="Apoyo alimentario"
      title="Jornadas de entrega"
      description="Almuerzos entregados a los estudiantes y cosechas que abastecieron cada jornada. Se realizan entre semana y los fines de semana."
    >
      <template #actions>
        <BaseButton v-if="canManage" icon="plus" @click="openForm()">Registrar jornada de entrega</BaseButton>
      </template>
    </PageHeader>

    <EmptyState
      v-if="!loading && !items.length"
      icon="calendar"
      title="Sin jornadas de entrega registradas"
      description="Registra la jornada con los almuerzos entregados y las cosechas usadas."
    />

    <div class="grid grid--cards">
      <BaseCard v-for="dist in items" :key="dist.id" leaf>
        <div class="dist">
          <div class="dist__date">
            <span class="eyebrow">{{ formatDate(dist.date) }}</span>
            <h3>{{ dist.title }}</h3>
          </div>
          <div class="dist__kpis">
            <span><BaseIcon name="users" :size="16" /> <strong class="num">{{ dist.beneficiaries }}</strong> almuerzos entregados</span>
            <span><BaseIcon name="scale" :size="16" /> <strong class="num">{{ formatKg(dist.totalKg) }}</strong></span>
          </div>
          <ul v-if="dist.items.length" class="dist__items" aria-label="Cosechas que abastecieron la jornada">
            <li v-for="item in dist.items" :key="item.harvest">
              <span>{{ item.species }}</span>
              <span class="num muted">{{ formatKg(item.quantityKg) }}</span>
            </li>
          </ul>
          <p v-else class="faint">Sin cosechas registradas del proyecto (abastecida con otras fuentes).</p>
          <p v-if="dist.notes" class="faint">{{ dist.notes }}</p>
          <div class="dist__actions">
            <BaseButton size="sm" variant="secondary" icon="leaf" @click="photosFor = dist">Fotos</BaseButton>
            <BaseButton v-if="canManage" size="sm" variant="ghost" icon="edit" @click="openForm(dist)">Editar</BaseButton>
            <BaseButton v-if="canDelete" size="sm" variant="ghost" icon="trash" @click="remove(dist)">Eliminar</BaseButton>
          </div>
        </div>
      </BaseCard>
    </div>

    <BasePagination v-model="page" :meta="meta" />

    <DistributionFormModal v-model:open="formOpen" :distribution="editing" @saved="load" />
    <BaseModal v-model:open="photosOpen" :title="photosFor?.title ?? 'Fotos'" description="Evidencias de la jornada para el sitio público." :width="760">
      <MediaManager v-if="photosFor" :owner="{ distributionId: photosFor.id }" :can-edit="canField" />
    </BaseModal>
  </div>
</template>

<style scoped>
.dist {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}
.dist__kpis {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-6);
  font-size: var(--text-sm);
  color: var(--ink-2);
}
.dist__kpis span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.dist__kpis strong {
  color: var(--ink);
}
.dist__items {
  list-style: none;
  margin: 0;
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-md);
  background: var(--paper);
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  font-size: var(--text-sm);
}
.dist__items li {
  display: flex;
  justify-content: space-between;
}
.dist__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}
</style>
