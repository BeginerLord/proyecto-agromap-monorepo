<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { BaseButton, BaseInput, BaseModal, BaseSelect } from '@/components/ui'
import { useAsyncAction } from '@/composables/useAsyncAction'
import { PERMISSION_LABELS, ROLE_LABELS, ROLES, type Permission, type Role } from '@/constants'
import type { User } from '@/models'
import { userService } from '@/services'
import { useAuthStore } from '@/stores/auth.store'

const props = defineProps<{ user?: User | null }>()
const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ saved: [user: User] }>()

const auth = useAuthStore()
const isAdmin = computed(() => auth.hasRole([ROLES.ADMIN]))
const isSelf = computed(() => !!props.user && props.user.id === auth.user?.id)

const form = reactive({
  name: '',
  email: '',
  role: ROLES.AGRONOMIST as Role,
  password: '',
  isActive: true,
  permissions: [] as Permission[],
})
const showPassword = ref(false)
const { pending, fieldErrors, run } = useAsyncAction()

watch(open, (value) => {
  if (!value) return
  const u = props.user
  Object.assign(form, {
    name: u?.name ?? '',
    email: u?.email ?? '',
    role: u?.role ?? ROLES.AGRONOMIST,
    password: '',
    isActive: u?.isActive ?? true,
    permissions: [...(u?.permissions ?? [])],
  })
  showPassword.value = false
})

// Solo un Administrador puede asignar el rol de administrador
const roleOptions = computed(() =>
  (Object.entries(ROLE_LABELS) as [Role, string][])
    .filter(([value]) => isAdmin.value || value !== ROLES.ADMIN)
    .map(([value, label]) => ({ value, label })),
)
const permissionList = Object.entries(PERMISSION_LABELS) as [Permission, { label: string; description: string }][]

function generate() {
  form.password = userService.generatePassword()
  showPassword.value = true
}

async function submit() {
  // El rol administrador ya tiene todos los permisos
  const permissions = form.role === ROLES.ADMIN ? [] : form.permissions
  const saved = await run(
    () =>
      props.user
        ? userService.update(props.user.id, {
            name: form.name.trim(),
            ...(!isSelf.value && { role: form.role, isActive: form.isActive }),
            ...(isAdmin.value && !isSelf.value && { permissions }),
          })
        : userService.create({
            name: form.name,
            email: form.email,
            role: form.role,
            password: form.password,
            ...(isAdmin.value && { permissions }),
          }),
    props.user ? 'Usuario actualizado' : 'Usuario creado',
  )
  if (saved) {
    emit('saved', saved)
    open.value = false
  }
}
</script>

<template>
  <BaseModal v-model:open="open" :title="user ? 'Editar usuario' : 'Nuevo usuario'" :width="600">
    <form id="user-form" class="stack" @submit.prevent="submit">
      <div class="grid grid--2">
        <BaseInput v-model="form.name" label="Nombre completo" required :error="fieldErrors.name" />
        <BaseInput
          v-model="form.email"
          label="Correo"
          type="email"
          autocomplete="off"
          :required="!user"
          :hint="user ? 'El correo no se puede cambiar.' : 'Con este correo iniciará sesión.'"
          :error="fieldErrors.email"
          :disabled="!!user"
        />
        <BaseSelect
          v-if="!isSelf"
          v-model="form.role"
          label="Rol"
          :options="roleOptions"
          info="Administrador: acceso total. Agrónomo: gestiona predios, cultivos, cosechas, bitácora y jornadas. Agricultor: registra cosechas, bitácora y fotos. Estudiante: solo consulta."
        />
        <label v-if="user && !isSelf" class="check">
          <input v-model="form.isActive" type="checkbox" />
          <span>
            <strong>Cuenta activa</strong>
            <small class="faint">Si la desactivas, no podrá iniciar sesión (sus registros se conservan).</small>
          </span>
        </label>
      </div>

      <div v-if="!user" class="stack">
        <BaseInput
          v-model="form.password"
          label="Contraseña inicial"
          :type="showPassword ? 'text' : 'password'"
          autocomplete="new-password"
          required
          hint="Entre 10 y 72 caracteres, con al menos una letra y un número."
          :error="fieldErrors.password"
        />
        <div>
          <BaseButton size="sm" variant="secondary" icon="refresh" @click="generate">Generar una segura</BaseButton>
        </div>
      </div>

      <fieldset v-if="isAdmin && !isSelf && form.role !== ROLES.ADMIN" class="perms">
        <legend class="eyebrow">Permisos adicionales</legend>
        <p class="faint">Dale a este usuario acceso a tareas que normalmente solo hace el Administrador.</p>
        <label v-for="[key, p] in permissionList" :key="key" class="check">
          <input v-model="form.permissions" type="checkbox" :value="key" />
          <span>
            <strong>{{ p.label }}</strong>
            <small class="faint">{{ p.description }}</small>
          </span>
        </label>
      </fieldset>
      <p v-else-if="form.role === ROLES.ADMIN" class="faint">El rol Administrador ya tiene todos los permisos.</p>
    </form>
    <template #footer>
      <BaseButton variant="ghost" @click="open = false">Cancelar</BaseButton>
      <BaseButton type="submit" form="user-form" :loading="pending" icon="check">{{ user ? 'Guardar' : 'Crear usuario' }}</BaseButton>
    </template>
  </BaseModal>
</template>

<style scoped>
.check {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  font-size: var(--text-sm);
  cursor: pointer;
}
.check input {
  margin-top: 3px;
  accent-color: var(--leaf-700);
  width: 16px;
  height: 16px;
}
.check span {
  display: flex;
  flex-direction: column;
}
.perms {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  margin: 0;
  padding: var(--space-4);
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
}
.perms legend {
  padding: 0 var(--space-2);
}
</style>
