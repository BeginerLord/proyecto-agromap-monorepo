import type { FastifyRequest } from 'fastify'
import type { CreateDistrictDto } from '../dtos/index.js'
import type { IDistrictService } from '../interfaces/services/index.js'
import { currentUser } from '../middlewares/index.js'

export class DistrictController {
  constructor(private readonly districts: IDistrictService) {}

  list = async () => ({ data: await this.districts.list() })

  create = (request: FastifyRequest<{ Body: CreateDistrictDto }>) =>
    this.districts.ensure(request.body.name, currentUser(request))
}
