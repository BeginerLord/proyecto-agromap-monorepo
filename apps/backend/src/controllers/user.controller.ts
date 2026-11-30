import type { FastifyReply, FastifyRequest } from 'fastify'
import type { CreateUserDto, IdParamDto, SetPasswordDto, UpdateUserDto, UserQueryDto } from '../dtos/index.js'
import type { IUserService } from '../interfaces/services/index.js'
import { currentUser } from '../middlewares/index.js'

export class UserController {
  constructor(private readonly users: IUserService) {}

  list = (request: FastifyRequest<{ Querystring: UserQueryDto }>) => this.users.list(request.query)

  getById = (request: FastifyRequest<{ Params: IdParamDto }>) => this.users.getById(request.params.id)

  create = async (request: FastifyRequest<{ Body: CreateUserDto }>, reply: FastifyReply) => {
    const user = await this.users.create(request.body, currentUser(request))
    return reply.status(201).send(user)
  }

  update = (request: FastifyRequest<{ Params: IdParamDto; Body: UpdateUserDto }>) =>
    this.users.update(request.params.id, request.body, currentUser(request))

  setPassword = async (request: FastifyRequest<{ Params: IdParamDto; Body: SetPasswordDto }>) => {
    await this.users.setPassword(request.params.id, request.body, currentUser(request))
    return { message: 'Contraseña actualizada; se cerraron las sesiones del usuario' }
  }

  remove = async (request: FastifyRequest<{ Params: IdParamDto }>, reply: FastifyReply) => {
    await this.users.remove(request.params.id, currentUser(request))
    return reply.status(204).send()
  }
}
