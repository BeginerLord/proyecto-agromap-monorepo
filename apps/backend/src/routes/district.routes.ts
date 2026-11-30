import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox'
import { controllers } from '../container.js'
import { ROLE_GROUPS } from '../constants/roles.js'
import { CreateDistrictDto, DistrictListResponseDto, DistrictResponseDto, errorResponses } from '../dtos/index.js'
import { authenticate, authorize } from '../middlewares/index.js'

export const districtRoutes: FastifyPluginAsyncTypebox = async (app) => {
  const ctrl = controllers.districts
  const tags = ['Predios']
  const security = [{ cookieAuth: [] }]

  app.addHook('preHandler', authenticate)

  app.get('/', {
    schema: { tags, security, summary: 'Listar corregimientos', response: { 200: DistrictListResponseDto } },
    handler: ctrl.list,
  })

  app.post('/', {
    preHandler: [authorize(...ROLE_GROUPS.MANAGERS)],
    schema: {
      tags,
      security,
      summary: 'Registrar corregimiento (o reutilizar el existente)',
      description:
        'Si ya existe uno con el mismo nombre sin importar mayúsculas, tildes ni espacios, lo devuelve en lugar de duplicarlo.',
      body: CreateDistrictDto,
      response: { 200: DistrictResponseDto, 400: errorResponses[400] },
    },
    handler: ctrl.create,
  })
}
