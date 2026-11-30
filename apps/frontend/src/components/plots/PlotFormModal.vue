<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import PlotMap from '@/components/map/PlotMap.vue'
import { BaseButton, BaseIcon, BaseInput, BaseModal, BaseSelect, BaseTextarea } from '@/components/ui'
import { SUN_EXPOSURE, WATER_ACCESS, toOptions } from '@/constants/labels'
import { useAsyncAction } from '@/composables/useAsyncAction'
import { useGeolocation } from '@/composables/useGeolocation'
import type { District, Plot } from '@/models'
import { districtService, emptyPlotForm, plotService, titleName, type PlotForm } from '@/services'

const props = defineProps<{ plot?: Plot | null }>()
const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ saved: [plot: Plot] }>()

const form = ref<PlotForm>(emptyPlotForm())
const { pending, fieldErrors, run } = useAsyncAction()
const geo = useGeolocation()

/** Pide la ubicación del dispositivo y la usa como punto del predio. */
async function useMyLocation() {
  const fix = await geo.locate()
  if (fix) onPick(fix)
}

const districts = ref<District[]>([])
const districtListId = useId()

/** Si lo escrito ya existe (aunque cambien mayúsculas o tildes) se reutiliza; si no, se registra como nuevo. */
const districtMatch = computed(() => districtService.match(districts.value, form.value.district))
const districtHint = computed(() => {
  const typed = form.value.district.trim()
  if (!typed) return 'Elige uno de la lista o escribe uno nuevo.'
  if (districtMatch.value) {
    return districtMatch.value.name === typed ? 'Corregimiento registrado.' : `Ya existe: se usará «${districtMatch.value.name}».`
  }
  return typed.length < 2 ? 'Escribe al menos 2 letras.' : `Nuevo corregimiento: se registrará como «${titleName(typed)}».`
})

watch(open, (value) => {
  if (!value) return
  void districtService.list().then((list) => (districts.value = list))
  form.value = props.plot ? plotService.toForm(props.plot) : emptyPlotForm()
  geo.status.value = 'idle'
  geo.message.value = null
  // En un predio nuevo se toma la ubicación automáticamente (el navegador pide permiso)
  if (!props.plot) void useMyLocation()
})

const picked = computed(() =>
  typeof form.value.lat === 'number' && typeof form.value.lng === 'number' ? { lat: form.value.lat, lng: form.value.lng } : null,
)

function onPick({ lat, lng }: { lat: number; lng: number }) {
  form.value.lat = Number(lat.toFixed(6))
  form.value.lng = Number(lng.toFixed(6))
}

async function submit() {
  if (districtMatch.value) form.value.district = districtMatch.value.name
  const saved = await run(
    () => plotService.save(form.value, props.plot?.id),
    props.plot ? 'Predio actualizado' : 'Predio registrado',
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
    :title="plot ? 'Editar predio' : 'Nuevo predio'"
    description="Georreferencia el predio y registra su caracterización agroecológica."
    :width="760"
  >
    <form id="plot-form" class="form" @submit.prevent="submit">
      <fieldset class="form__group">
        <legend class="eyebrow">Identificación</legend>
        <div class="grid grid--2">
          <BaseInput v-model="form.name" label="Nombre del predio" required :error="fieldErrors.name" />
          <BaseInput
            v-model="form.district"
            label="Corregimiento"
            :list="districtListId"
            placeholder="Escribe o elige…"
            autocomplete="off"
            required
            :hint="districtHint"
            info="Si el corregimiento no está en la lista, escríbelo y quedará registrado para los próximos predios. No se duplica: «martinez», «MARTÍNEZ» y «Martínez» son el mismo."
          />
          <datalist :id="districtListId">
            <option v-for="d in districts" :key="d.id" :value="d.name" />
          </datalist>
          <BaseInput v-model="form.ownerName" label="Propietario" required :error="fieldErrors['owner.name']" />
          <BaseInput v-model="form.ownerPhone" label="Teléfono" type="tel" />
          <BaseInput v-model="form.address" label="Referencia / dirección" />
          <BaseInput v-model="form.areaM2" label="Área (m²)" type="number" min="0" />
        </div>
      </fieldset>

      <fieldset class="form__group">
        <legend class="eyebrow">Ubicación</legend>
        <div class="geo">
          <p class="geo__status" :class="`geo__status--${geo.status.value}`" role="status">
            <BaseIcon :name="geo.status.value === 'located' ? 'check' : 'pin'" :size="16" />
            <span v-if="geo.status.value === 'locating'">Obteniendo tu ubicación… acepta el permiso del navegador.</span>
            <span v-else-if="geo.status.value === 'located' && geo.fix.value">
              Ubicación tomada del dispositivo (precisión ±{{ geo.fix.value.accuracy }} m). Puedes ajustarla con un clic en el mapa.
            </span>
            <span v-else-if="geo.message.value">{{ geo.message.value }}</span>
            <span v-else>Usa tu ubicación actual o haz clic en el mapa para marcar el predio.</span>
          </p>
          <BaseButton size="sm" variant="secondary" icon="pin" :loading="geo.status.value === 'locating'" @click="useMyLocation">
            Usar mi ubicación
          </BaseButton>
        </div>
        <PlotMap pickable :picked="picked" height="260px" @pick="onPick" />
        <div class="grid grid--2">
          <BaseInput v-model="form.lat" label="Latitud" type="number" step="0.000001" required />
          <BaseInput v-model="form.lng" label="Longitud" type="number" step="0.000001" required />
        </div>
      </fieldset>

      <fieldset class="form__group">
        <legend class="eyebrow">Caracterización</legend>
        <div class="grid grid--2">
          <BaseInput v-model="form.soilType" label="Tipo de suelo" placeholder="Franco arcilloso…" />
          <BaseSelect v-model="form.waterAccess" label="Acceso a agua" :options="toOptions(WATER_ACCESS)" placeholder="—" />
          <BaseSelect v-model="form.sunExposure" label="Exposición solar" :options="toOptions(SUN_EXPOSURE)" placeholder="—" />
          <BaseInput v-model="form.landUseHistory" label="Historial de uso" />
        </div>
        <BaseTextarea v-model="form.notes" label="Observaciones" :rows="3" />
      </fieldset>
    </form>

    <template #footer>
      <BaseButton variant="ghost" @click="open = false">Cancelar</BaseButton>
      <BaseButton type="submit" form="plot-form" :loading="pending" icon="check">Guardar predio</BaseButton>
    </template>
  </BaseModal>
</template>

<style scoped>
.form {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}
.form__group {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  margin: 0;
  padding: 0;
  border: 0;
}
.form__group legend {
  margin-bottom: var(--space-3);
}
.geo {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  flex-wrap: wrap;
}
.geo__status {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  flex: 1;
  min-width: 240px;
  font-size: var(--text-sm);
  color: var(--ink-2);
}
.geo__status :deep(svg) {
  margin-top: 2px;
}
.geo__status--located {
  color: var(--leaf-800);
}
.geo__status--denied,
.geo__status--error,
.geo__status--unsupported {
  color: var(--clay-700);
}
</style>
