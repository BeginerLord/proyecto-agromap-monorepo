/** Permisos delegables (deben coincidir con apps/backend/src/constants/permissions.ts). */
export const PERMISSIONS = {
  USERS_MANAGE: 'users.manage',
  USERS_PASSWORDS: 'users.passwords',
  DISTRIBUTIONS_DELETE: 'distributions.delete',
  SENSORS_CONFIGURE: 'sensors.configure',
} as const

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS]

/** Texto que ve el Administrador al otorgar cada permiso. */
export const PERMISSION_LABELS: Record<Permission, { label: string; description: string }> = {
  'users.manage': {
    label: 'Gestionar usuarios',
    description: 'Agregar, editar, activar o desactivar y eliminar usuarios que no sean administradores.',
  },
  'users.passwords': {
    label: 'Restablecer contraseñas',
    description: 'Asignar una contraseña nueva a usuarios que no sean administradores.',
  },
  'distributions.delete': {
    label: 'Eliminar jornadas de entrega',
    description: 'Borrar jornadas; los kilos usados vuelven a sus cosechas.',
  },
  'sensors.configure': {
    label: 'Configurar sensores',
    description: 'Registrar y eliminar dispositivos de sensores.',
  },
}
