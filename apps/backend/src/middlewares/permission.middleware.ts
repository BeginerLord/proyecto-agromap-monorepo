import type { FastifyRequest, preHandlerAsyncHookHandler } from 'fastify'
import { hasAnyPermission, type Permission } from '../constants/permissions.js'
import { ROLES } from '../constants/roles.js'
import { ForbiddenException, UnauthorizedException } from '../exceptions/index.js'
import { UserModel } from '../models/index.js'

/**
 * Exige alguno de los permisos indicados (el Administrador pasa siempre). Debe ir después de `authenticate`.
 * Los permisos se leen de la base en cada petición: si un Administrador los retira, el cambio aplica de inmediato.
 */
export function requirePermission(...permissions: Permission[]): preHandlerAsyncHookHandler {
  return async function permissionHandler(request: FastifyRequest) {
    const user = request.user
    if (!user) throw new UnauthorizedException()
    if (user.role === ROLES.ADMIN) return
    const current = await UserModel.findById(user.id).select('role permissions isActive').lean()
    if (!current?.isActive || !hasAnyPermission({ role: current.role, permissions: current.permissions }, ...permissions)) {
      throw new ForbiddenException('No tienes permiso para esta acción')
    }
  }
}
