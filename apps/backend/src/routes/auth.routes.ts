import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox'
import { controllers } from '../container.js'
import {
  AuthResponseDto,
  ChangeOwnPasswordDto,
  LoginDto,
  MessageResponseDto,
  RegisterDto,
  errorResponses,
} from '../dtos/index.js'
import { env } from '../config/env.js'
import { ForbiddenException } from '../exceptions/index.js'
import { authenticate } from '../middlewares/index.js'

export const authRoutes: FastifyPluginAsyncTypebox = async (app) => {
  const ctrl = controllers.auth
  const tags = ['Auth']

  app.post('/register', {
    config: { rateLimit: { max: 10, timeWindow: '1 minute' } },
    // El panel es solo para el equipo (Administrador e Ingeniero agrónomo): el registro está cerrado
    preHandler: async () => {
      if (!env.auth.allowRegistration) throw new ForbiddenException('El registro de cuentas está deshabilitado')
    },
    schema: {
      tags,
      summary: 'Registrar cuenta (rol estudiante)',
      description: 'Deshabilitado salvo que ALLOW_REGISTRATION=true. Crea la cuenta y deja la sesión iniciada mediante cookies httpOnly.',
      body: RegisterDto,
      response: { 201: AuthResponseDto, 400: errorResponses[400], 403: errorResponses[403], 409: errorResponses[409] },
    },
    handler: ctrl.register,
  })

  app.post('/login', {
    config: { rateLimit: { max: 10, timeWindow: '1 minute' } },
    schema: {
      tags,
      summary: 'Iniciar sesión',
      description: 'Valida credenciales y emite las cookies `agromap_at` (acceso) y `agromap_rt` (refresco).',
      body: LoginDto,
      response: { 200: AuthResponseDto, 401: errorResponses[401], 403: errorResponses[403] },
    },
    handler: ctrl.login,
  })

  app.post('/refresh', {
    schema: {
      tags,
      summary: 'Renovar sesión',
      description: 'Usa la cookie de refresco para emitir un nuevo par de tokens (rotación).',
      response: { 200: AuthResponseDto, 401: errorResponses[401] },
    },
    handler: ctrl.refresh,
  })

  app.post('/logout', {
    preHandler: [authenticate],
    schema: {
      tags,
      summary: 'Cerrar sesión',
      description: 'Invalida los refresh tokens emitidos y borra las cookies.',
      security: [{ cookieAuth: [] }],
      response: { 200: MessageResponseDto, 401: errorResponses[401] },
    },
    handler: ctrl.logout,
  })

  app.patch('/password', {
    preHandler: [authenticate],
    config: { rateLimit: { max: 10, timeWindow: '1 minute' } },
    schema: {
      tags,
      summary: 'Cambiar mi contraseña',
      description: 'Exige la contraseña actual. Cierra las sesiones abiertas en otros equipos y renueva la actual.',
      security: [{ cookieAuth: [] }],
      body: ChangeOwnPasswordDto,
      response: { 200: MessageResponseDto, 400: errorResponses[400], 401: errorResponses[401] },
    },
    handler: ctrl.changePassword,
  })

  app.get('/me', {
    preHandler: [authenticate],
    schema: {
      tags,
      summary: 'Usuario de la sesión actual',
      security: [{ cookieAuth: [] }],
      response: { 200: AuthResponseDto, 401: errorResponses[401] },
    },
    handler: ctrl.me,
  })
}
