import type {
  CommentAuthorRole,
  CommentStatus,
  CropStatus,
  FieldLogType,
  EvidenceType,
  HarvestQuality,
  RecordStatus,
  SunExposure,
  WaterAccess,
} from '@/models'
import type { Role } from './roles'

/** Tonos de la paleta usados por BaseBadge. */
export type Tone = 'leaf' | 'soil' | 'sun' | 'water' | 'clay' | 'neutral'

export const ROLE_LABELS: Record<Role, string> = {
  admin: 'Administrador',
  agronomist: 'Agrónomo',
  farmer: 'Agricultor',
  student: 'Estudiante',
}

export const CROP_STATUS: Record<CropStatus, { label: string; tone: Tone }> = {
  planned: { label: 'Planificado', tone: 'neutral' },
  planted: { label: 'Sembrado', tone: 'soil' },
  growing: { label: 'En crecimiento', tone: 'leaf' },
  harvesting: { label: 'En cosecha', tone: 'sun' },
  finished: { label: 'Finalizado', tone: 'water' },
  lost: { label: 'Perdido', tone: 'clay' },
}

export const FIELD_LOG_TYPES: Record<FieldLogType, { label: string; tone: Tone }> = {
  sowing: { label: 'Siembra', tone: 'soil' },
  irrigation: { label: 'Riego', tone: 'water' },
  fertilization: { label: 'Fertilización', tone: 'leaf' },
  pest_control: { label: 'Control fitosanitario', tone: 'clay' },
  weeding: { label: 'Deshierbe', tone: 'soil' },
  observation: { label: 'Observación', tone: 'neutral' },
  harvest: { label: 'Cosecha', tone: 'sun' },
  sensor_alert: { label: 'Alerta de sensor', tone: 'clay' },
  other: { label: 'Otro', tone: 'neutral' },
}

export const EVIDENCE_TYPES: Record<EvidenceType, { label: string; tone: Tone }> = {
  photo: { label: 'Con foto', tone: 'leaf' },
  testimony: { label: 'Testimonio', tone: 'sun' },
  none: { label: 'Sin evidencia', tone: 'clay' },
}

export const RECORD_STATUS: Record<RecordStatus, { label: string; tone: Tone }> = {
  pending: { label: 'Pendiente de completar', tone: 'clay' },
  to_verify: { label: 'Por verificar', tone: 'sun' },
  verified: { label: 'Verificado', tone: 'leaf' },
}

export const HARVEST_QUALITY: Record<HarvestQuality, { label: string; tone: Tone }> = {
  high: { label: 'Alta', tone: 'leaf' },
  medium: { label: 'Media', tone: 'sun' },
  low: { label: 'Baja', tone: 'clay' },
}

export const WATER_ACCESS: Record<WaterAccess, string> = {
  none: 'Sin acceso',
  limited: 'Limitado',
  permanent: 'Permanente',
}

export const SUN_EXPOSURE: Record<SunExposure, string> = {
  low: 'Baja',
  medium: 'Media',
  high: 'Alta',
}

export const METRIC_LABELS: Record<string, string> = {
  soil_moisture: 'Humedad del suelo',
  soil_temperature: 'Temperatura del suelo',
  soil_ph: 'pH del suelo',
  soil_ec: 'Conductividad',
  air_temperature: 'Temperatura del aire',
  air_humidity: 'Humedad relativa',
  light: 'Luminosidad',
  rainfall: 'Precipitación',
  battery: 'Batería',
}

export const COMMENT_AUTHOR_ROLES: Record<CommentAuthorRole, string> = {
  student: 'Estudiante',
  volunteer: 'Voluntario/a',
  farmer: 'Familia agricultora',
  teacher: 'Docente',
  visitor: 'Visitante',
}

export const COMMENT_STATUS: Record<CommentStatus, { label: string; tone: Tone }> = {
  pending: { label: 'Pendiente', tone: 'sun' },
  approved: { label: 'Publicado', tone: 'leaf' },
  rejected: { label: 'Rechazado', tone: 'clay' },
}

/** Corregimientos del piloto. */
export const DISTRICTS = ['Martínez', 'Mateo Gómez']

export const toOptions = <T extends string>(record: Record<T, string | { label: string }>) =>
  (Object.entries(record) as [T, string | { label: string }][]).map(([value, item]) => ({
    value,
    label: typeof item === 'string' ? item : item.label,
  }))

/** Textos de ayuda (tooltips) de las cosechas. */
export const HARVEST_HELP = {
  quality:
    'Valoración del producto cosechado. Alta: buen tamaño y color, sin daños ni plagas. ' +
    'Media: aceptable, con defectos menores (es el valor por defecto). Baja: con daños, plagas o ' +
    'maduración irregular; hay que seleccionarlo antes de usarlo. Es informativa: no cambia ningún cálculo.',
  quantity: 'Kilos totales recogidos en esta cosecha. Al editarla no puede quedar por debajo de lo ya usado en jornadas.',
  used: 'Kilos de esta cosecha que ya se usaron en jornadas de entrega. Haz clic en el valor para ver en qué jornadas y cuántos kilos en cada una.',
  available:
    'Kilos que aún no se han usado en jornadas: cosechado − usado en jornadas. La barra muestra el porcentaje ' +
    'que queda. Baja al registrar una jornada con esta cosecha y vuelve a subir si la jornada se edita o elimina.',
} as const
