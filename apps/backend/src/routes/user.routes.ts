import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox'
import { controllers } from '../container.js'
import { PERMISSIONS } from '../constants/permissions.js'
import {
  CreateUserDto,
  IdParamDto,
  MessageResponseDto,
  SetPasswordDto,
  UpdateUserDto,
  UserListResponseDto,
  UserQueryDto,
  UserResponseDto,
  errorResponses,
} from '../dtos/index.js'
import { authenticate, requirePermission } from '../middlewares/index.js'

/**
 * Usuarios. El Administrador tiene acceso total; otros usuarios solo con el permiso
 * correspondiente (`users.manage` o `users.passwords`), que solo un Administrador otorga.
 */
export const userRoutes: FastifyPluginAsyncTypebox = async (app) => {
  const ctrl = controllers.users
  const tags = ['Usuarios']
  const security = [{ cookieAuth: [] }]
  const canSee = requirePermission(PERMISSIONS.USERS_MANAGE, PERMISSIONS.USERS_PASSWORDS)
  const canManage = requirePermission(PERMISSIONS.USERS_MANAGE)
  const canSetPasswords = requirePermission(PERMISSIONS.USERS_PASSWORDS)

  app.addHook('preHandler', authenticate)

  app.get('/', {
    preHandler: [canSee],
    schema: { tags, security, summary: 'Listar usuarios', querystring: UserQueryDto, response: { 200: UserListResponseDto } },
    handler: ctrl.list,
  })

  app.get('/:id', {
    preHandler: [canSee],
    schema: {
      tags,
      security,
      summary: 'Obtener usuario',
      params: IdParamDto,
      response: { 200: UserResponseDto, 404: errorResponses[404] },
    },
    handler: ctrl.getById,
  })

  app.post('/', {
    preHandler: [canManage],
    schema: {
      tags,
      security,
      summary: 'Crear usuario',
      description: 'Solo un Administrador puede crear administradores u otorgar permisos.',
      body: CreateUserDto,
      response: { 201: UserResponseDto, 400: errorResponses[400], 403: errorResponses[403], 409: errorResponses[409] },
    },
    handler: ctrl.create,
  })

  app.patch('/:id', {
    preHandler: [canManage],
    schema: {
      tags,
      security,
      summary: 'Actualizar nombre, rol, estado o permisos de un usuario',
      description: 'Los permisos y el rol de administrador solo los cambia un Administrador.',
      params: IdParamDto,
      body: UpdateUserDto,
      response: { 200: UserResponseDto, 400: errorResponses[400], 403: errorResponses[403], 404: errorResponses[404] },
    },
    handler: ctrl.update,
  })

  app.put('/:id/password', {
    preHandler: [canSetPasswords],
    config: { rateLimit: { max: 20, timeWindow: '1 minute' } },
    schema: {
      tags,
      security,
      summary: 'Asignar una contraseña nueva a un usuario',
      description: 'Cierra las sesiones abiertas del usuario. La contraseña de un administrador solo la cambia un Administrador.',
      params: IdParamDto,
      body: SetPasswordDto,
      response: { 200: MessageResponseDto, 400: errorResponses[400], 403: errorResponses[403], 404: errorResponses[404] },
    },
    handler: ctrl.setPassword,
  })

  app.delete('/:id', {
    preHandler: [canManage],
    schema: {
      tags,
      security,
      summary: 'Eliminar usuario',
      description: 'Falla con 409 si el usuario tiene registros a su nombre (en ese caso, desactívalo).',
      params: IdParamDto,
      response: {
        204: { type: 'null', description: 'Eliminado' },
        400: errorResponses[400],
        403: errorResponses[403],
        404: errorResponses[404],
        409: errorResponses[409],
      },
    },
    handler: ctrl.remove,
  })
}
