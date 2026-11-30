<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import PasswordModal from '@/components/users/PasswordModal.vue'
import UserFormModal from '@/components/users/UserFormModal.vue'
import { BaseBadge, BaseButton, BaseCard, BasePagination, PageHeader, SearchInput } from '@/components/ui'
import { useAsyncAction } from '@/composables/useAsyncAction'
import { usePaginatedList } from '@/composables/usePaginatedList'
import { PERMISSION_LABELS, PERMISSIONS, ROLE_LABELS, ROLES } from '@/constants'
import type { User, UserQuery } from '@/models'
import { userService } from '@/services'
import { useAuthStore } from '@/stores/auth.store'
import { formatDateTime, initials } from '@/utils/format'

const auth = useAuthStore()
const { run } = useAsyncAction()
const { items, meta, filters, page, load } = usePaginatedList<User, UserQuery>((q) => userService.list(q), { search: '' })

const isAdmin = computed(() => auth.hasRole([ROLES.ADMIN]))
const canManage = computed(() => auth.can(PERMISSIONS.USERS_MANAGE))
const canPasswords = computed(() => auth.can(PERMISSIONS.USERS_PASSWORDS))

// Mismas reglas que el backend: solo un Administrador toca a otro administrador; nadie se borra a sí mismo
const isSelf = (user: User) => user.id === auth.user?.id
const reachable = (user: User) => isAdmin.value || user.role !== ROLES.ADMIN
const canEdit = (user: User) => canManage.value && reachable(user)
const canSetPassword = (user: User) => canPasswords.value && reachable(user) && !isSelf(user)
const canRemove = (user: User) => canManage.value && reachable(user) && !isSelf(user)

const formOpen = ref(false)
const editing = ref<User | null>(null)
const passwordOpen = ref(false)
const passwordFor = ref<User | null>(null)

function openForm(user: User | null = null) {
  editing.value = user
  formOpen.value = true
}
function openPassword(user: User) {
  passwordFor.value = user
  passwordOpen.value = true
}

async function toggleActive(user: User) {
  const action = user.isActive ? 'desactivar' : 'activar'
  if (!confirm(`¿Seguro que quieres ${action} a ${user.name}?`)) return
  await run(() => userService.update(user.id, { isActive: !user.isActive }), 'Usuario actualizado')
  await load()
}

async function remove(user: User) {
  const message =
    `¿Eliminar definitivamente a ${user.name} (${user.email})?\n\n` +
    'Si tiene registros a su nombre no se podrá eliminar; en ese caso desactívalo. Esta acción no se puede deshacer.'
  if (!confirm(message)) return
  await run(() => userService.remove(user.id), 'Usuario eliminado')
  await load()
}

onMounted(load)
</script>

<template>
  <div>
    <PageHeader eyebrow="Administración" title="Usuarios" description="Cuentas del equipo, roles, permisos y contraseñas.">
      <template #actions>
        <BaseButton v-if="canManage" icon="plus" @click="openForm()">Nuevo usuario</BaseButton>
      </template>
    </PageHeader>

    <BaseCard padding="none">
      <div style="padding: var(--space-4)">
        <SearchInput v-model="filters.search" placeholder="Buscar por nombre o correo" />
      </div>
      <div style="overflow-x: auto">
        <table class="table">
          <thead>
            <tr>
              <th>Usuario</th>
              <th>Rol</th>
              <th>Permisos</th>
              <th>Estado</th>
              <th>Último acceso</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="user in items" :key="user.id">
              <td>
                <div class="who">
                  <span class="who__avatar">{{ initials(user.name) }}</span>
                  <div>
                    <strong>{{ user.name }}</strong>
                    <span v-if="isSelf(user)" class="faint"> (tú)</span>
                    <div class="faint">{{ user.email }}</div>
                  </div>
                </div>
              </td>
              <td>{{ ROLE_LABELS[user.role] }}</td>
              <td>
                <span v-if="user.role === ROLES.ADMIN" class="faint">Todos</span>
                <div v-else-if="user.permissions.length" class="perms">
                  <BaseBadge v-for="p in user.permissions" :key="p" tone="water">{{ PERMISSION_LABELS[p]?.label ?? p }}</BaseBadge>
                </div>
                <span v-else class="faint">—</span>
              </td>
              <td>
                <button
                  type="button"
                  class="status-btn"
                  :disabled="isSelf(user) || !canEdit(user)"
                  :title="isSelf(user) ? 'No puedes desactivarte' : 'Activar o desactivar'"
                  @click="toggleActive(user)"
                >
                  <BaseBadge :tone="user.isActive ? 'leaf' : 'clay'">{{ user.isActive ? 'Activo' : 'Inactivo' }}</BaseBadge>
                </button>
              </td>
              <td class="faint">{{ formatDateTime(user.lastLoginAt) }}</td>
              <td class="actions">
                <BaseButton v-if="canEdit(user)" size="sm" variant="ghost" icon="edit" @click="openForm(user)">Editar</BaseButton>
                <BaseButton v-if="canSetPassword(user)" size="sm" variant="ghost" icon="key" @click="openPassword(user)">
                  Contraseña
                </BaseButton>
                <BaseButton v-if="canRemove(user)" size="sm" variant="ghost" icon="trash" @click="remove(user)">Eliminar</BaseButton>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div style="padding: 0 var(--space-4) var(--space-4)"><BasePagination v-model="page" :meta="meta" /></div>
    </BaseCard>

    <UserFormModal v-model:open="formOpen" :user="editing" @saved="load" />
    <PasswordModal v-model:open="passwordOpen" :user="passwordFor" />
  </div>
</template>

<style scoped>
.who {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}
.who__avatar {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: var(--radius-leaf-sm);
  background: var(--leaf-100);
  color: var(--leaf-800);
  font-size: var(--text-xs);
  font-weight: 700;
}
.perms {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1);
}
.status-btn {
  border: 0;
  background: none;
  padding: 0;
  cursor: pointer;
}
.status-btn:disabled {
  cursor: not-allowed;
}
.actions {
  white-space: nowrap;
  text-align: right;
}
</style>
