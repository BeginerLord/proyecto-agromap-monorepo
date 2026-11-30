<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { BaseButton, BaseInput, BaseModal } from '@/components/ui'
import { useAsyncAction } from '@/composables/useAsyncAction'
import type { User } from '@/models'
import { authService, userService } from '@/services'

/**
 * Sin `user`: el usuario cambia SU contraseña (pide la actual).
 * Con `user`: un Administrador (o quien tenga el permiso) asigna una contraseña nueva a otro usuario.
 */
const props = defineProps<{ user?: User | null }>()
const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ saved: [] }>()

const form = reactive({ current: '', password: '', confirm: '' })
const visible = ref(false)
const { pending, run } = useAsyncAction()

watch(open, (value) => {
  if (value) Object.assign(form, { current: '', password: '', confirm: '' })
  visible.value = false
})

const isOwn = computed(() => !props.user)
const rules = computed(() => ({
  length: form.password.length >= 10,
  letter: /\p{L}/u.test(form.password),
  digit: /\d/.test(form.password),
  same: !!form.password && form.password === form.confirm,
}))
const valid = computed(() => Object.values(rules.value).every(Boolean) && (!isOwn.value || !!form.current))

function generate() {
  form.password = form.confirm = userService.generatePassword()
  visible.value = true
}

async function submit() {
  if (!valid.value) return
  const done = await run(
    () =>
      isOwn.value
        ? authService.changePassword({ currentPassword: form.current, newPassword: form.password })
        : userService.setPassword(props.user!.id, form.password),
    isOwn.value ? 'Contraseña actualizada' : `Contraseña de ${props.user!.name} actualizada`,
  )
  if (done) {
    emit('saved')
    open.value = false
  }
}
</script>

<template>
  <BaseModal
    v-model:open="open"
    :title="isOwn ? 'Cambiar mi contraseña' : `Cambiar contraseña de ${user?.name}`"
    :description="
      isOwn
        ? 'Se cerrará tu sesión en los demás equipos.'
        : 'Se cerrarán las sesiones abiertas del usuario. Entrégale la nueva contraseña por un medio seguro.'
    "
    :width="480"
  >
    <form id="password-form" class="stack" @submit.prevent="submit">
      <BaseInput
        v-if="isOwn"
        v-model="form.current"
        label="Contraseña actual"
        type="password"
        autocomplete="current-password"
        required
        revealable
      />
      <BaseInput
        v-model="form.password"
        label="Nueva contraseña"
        :type="visible ? 'text' : 'password'"
        autocomplete="new-password"
        required
      />
      <BaseInput
        v-model="form.confirm"
        label="Repite la nueva contraseña"
        :type="visible ? 'text' : 'password'"
        autocomplete="new-password"
        required
      />
      <div class="row row--wrap">
        <BaseButton v-if="!isOwn" size="sm" variant="secondary" icon="refresh" @click="generate">Generar una segura</BaseButton>
        <label class="show">
          <input v-model="visible" type="checkbox" />
          <span>Mostrar contraseña</span>
        </label>
      </div>
      <ul class="rules" aria-label="Requisitos de la contraseña">
        <li :class="{ ok: rules.length }">Al menos 10 caracteres</li>
        <li :class="{ ok: rules.letter }">Al menos una letra</li>
        <li :class="{ ok: rules.digit }">Al menos un número</li>
        <li :class="{ ok: rules.same }">Las dos contraseñas coinciden</li>
      </ul>
    </form>
    <template #footer>
      <BaseButton variant="ghost" @click="open = false">Cancelar</BaseButton>
      <BaseButton type="submit" form="password-form" :loading="pending" :disabled="!valid" icon="check">
        Guardar contraseña
      </BaseButton>
    </template>
  </BaseModal>
</template>

<style scoped>
.show {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--text-sm);
  color: var(--ink-2);
  cursor: pointer;
}
.rules {
  margin: 0;
  padding-left: var(--space-5);
  font-size: var(--text-sm);
  color: var(--ink-3);
}
.rules li.ok {
  color: var(--leaf-700);
}
.rules li.ok::marker {
  content: '✓  ';
}
</style>
