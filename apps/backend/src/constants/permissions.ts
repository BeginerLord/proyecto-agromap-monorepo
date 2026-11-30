import { ROLES, type Role } from './roles.js'

/**
 * Permisos delegables. El Administrador los tiene todos de forma implícita; a los demás
 * usuarios solo un Administrador puede otorgárselos.
 */
export const PERMISSIONS = {
  /** Ver, crear, editar, activar/desactivar y eliminar usuarios que no sean administradores. */
  USERS_MANAGE: 'users.manage',
  /** Restablecer la contraseña de usuarios que no sean administradores. */
  USERS_PASSWORDS: 'users.passwords',
  /** Eliminar jornadas de entrega. */
  DISTRIBUTIONS_DELETE: 'distributions.delete',
  /** Registrar, editar y eliminar dispositivos de sensores (configuración). */
  SENSORS_CONFIGURE: 'sensors.configure',
} as const

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS]

export const PERMISSION_VALUES = Object.values(PERMISSIONS) as Permission[]

/** ¿El usuario tiene alguno de los permisos? El Administrador siempre sí. */
export function hasAnyPermission(user: { role: Role; permissions?: readonly string[] }, ...required: Permission[]): boolean {
  return user.role === ROLES.ADMIN || required.some((p) => user.permissions?.includes(p))
}
