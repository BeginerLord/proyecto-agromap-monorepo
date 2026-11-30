import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox'
import { controllers } from '../container.js'
import { PERMISSIONS } from '../constants/permissions.js'
import { ROLE_GROUPS } from '../constants/roles.js'
import {
  CreateDistributionDto,
  DistributionListResponseDto,
  DistributionQueryDto,
  DistributionResponseDto,
  ErrorResponseDto,
  IdParamDto,
  UpdateDistributionDto,
  errorResponses,
} from '../dtos/index.js'
import { authenticate, authorize, requirePermission } from '../middlewares/index.js'

export const distributionRoutes: FastifyPluginAsyncTypebox = async (app) => {
  const ctrl = controllers.distributions
  const tags = ['Jornadas de entrega']
  const security = [{ cookieAuth: [] }]

  app.addHook('preHandler', authenticate)

  app.get('/', {
    schema: {
      tags,
      security,
      summary: 'Listar jornadas de entrega de almuerzos',
      querystring: DistributionQueryDto,
      response: { 200: DistributionListResponseDto },
    },
    handler: ctrl.list,
  })

  app.get('/:id', {
    schema: {
      tags,
      security,
      summary: 'Obtener jornada de entrega',
      params: IdParamDto,
      response: { 200: DistributionResponseDto, 404: errorResponses[404] },
    },
    handler: ctrl.getById,
  })

  app.post('/', {
    preHandler: [authorize(...ROLE_GROUPS.MANAGERS)],
    schema: {
      tags,
      security,
      summary: 'Registrar jornada de entrega',
      description:
        'Descuenta los kilos de cada cosecha incluida. Falla con 422 si no hay stock suficiente o si la cosecha es posterior a la jornada.',
      body: CreateDistributionDto,
      response: { 201: DistributionResponseDto, 404: errorResponses[404], 422: ErrorResponseDto },
    },
    handler: ctrl.create,
  })

  app.patch('/:id', {
    preHandler: [authorize(...ROLE_GROUPS.MANAGERS)],
    schema: {
      tags,
      security,
      summary: 'Editar jornada de entrega (administrador o ingeniero agrónomo)',
      description: 'Si cambian las cosechas usadas, devuelve los kilos anteriores y descuenta los nuevos.',
      params: IdParamDto,
      body: UpdateDistributionDto,
      response: { 200: DistributionResponseDto, 403: errorResponses[403], 404: errorResponses[404], 422: ErrorResponseDto },
    },
    handler: ctrl.update,
  })

  app.delete('/:id', {
    preHandler: [requirePermission(PERMISSIONS.DISTRIBUTIONS_DELETE)],
    schema: {
      tags,
      security,
      summary: 'Eliminar jornada de entrega (administrador o permiso distributions.delete)',
      description: 'Devuelve a cada cosecha los kilos descontados. Falla con 409 si la jornada tiene fotos o experiencias.',
      params: IdParamDto,
      response: { 204: { type: 'null', description: 'Eliminada' }, 403: errorResponses[403], 404: errorResponses[404], 409: errorResponses[409] },
    },
    handler: ctrl.remove,
  })
}
