import { ROLES } from '../constants/roles.js'
import type { CreateUserDto, SetPasswordDto, UpdateUserDto, UserQueryDto } from '../dtos/index.js'
import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from '../exceptions/index.js'
import type { AuthUser } from '../interfaces/common/auth.interface.js'
import type { PaginatedResult } from '../interfaces/common/pagination.interface.js'
import type { User } from '../interfaces/entities/index.js'
import type { IUserRepository } from '../interfaces/repositories/index.js'
import type { IPasswordHasher, IUserService } from '../interfaces/services/index.js'
import { compact, resolvePagination, searchFilter, toPaginated } from '../utils/index.js'

/**
 * Gestión de usuarios.
 * - El Administrador puede todo, incluido otorgar permisos y crear otros administradores.
 * - Quien tiene el permiso `users.manage` gestiona usuarios que NO son administradores y no puede
 *   cambiar permisos ni asignar el rol de administrador (evita que alguien se dé más acceso).
 * - Nunca puede quedar el sistema sin un Administrador activo.
 */
export class UserService implements IUserService {
  constructor(
    private readonly users: IUserRepository,
    private readonly hasher: IPasswordHasher,
  ) {}

  async list(query: UserQueryDto): Promise<PaginatedResult<User>> {
    const pagination = resolvePagination(query)
    const filter = {
      ...searchFilter(query.search, ['name', 'email']),
      ...(query.role && { role: query.role }),
    }
    return toPaginated(await this.users.findMany({ ...pagination, filter, sort: { name: 1 } }), pagination)
  }

  async getById(id: string): Promise<User> {
    const user = await this.users.findById(id)
    if (!user) throw new NotFoundException('Usuario', id)
    return user
  }

  async create(dto: CreateUserDto, actor: AuthUser): Promise<User> {
    const isAdmin = actor.role === ROLES.ADMIN
    if (!isAdmin && dto.role === ROLES.ADMIN) throw new ForbiddenException('Solo un Administrador puede crear administradores')
    if (!isAdmin && dto.permissions?.length) throw new ForbiddenException('Solo un Administrador puede otorgar permisos')

    const email = dto.email.trim().toLowerCase()
    if (await this.users.exists({ email })) throw new ConflictException('Ya existe un usuario con ese correo')
    return this.users.create({
      name: dto.name.trim(),
      email,
      role: dto.role,
      // El rol administrador ya tiene todos los permisos
      permissions: dto.role === ROLES.ADMIN ? [] : (dto.permissions ?? []),
      passwordHash: await this.hasher.hash(dto.password),
    })
  }

  async update(id: string, dto: UpdateUserDto, actor: AuthUser): Promise<User> {
    const target = await this.getById(id)
    const isAdmin = actor.role === ROLES.ADMIN

    if (actor.id === id && (dto.role !== undefined || dto.isActive === false || dto.permissions !== undefined)) {
      throw new BadRequestException('No puedes cambiar tu propio rol, permisos ni desactivarte')
    }
    if (!isAdmin) {
      if (target.role === ROLES.ADMIN) throw new ForbiddenException('Solo un Administrador puede modificar a otro administrador')
      if (dto.role === ROLES.ADMIN) throw new ForbiddenException('Solo un Administrador puede asignar el rol de administrador')
      if (dto.permissions !== undefined) throw new ForbiddenException('Solo un Administrador puede cambiar permisos')
    }
    const losesAdmin = target.role === ROLES.ADMIN && ((dto.role !== undefined && dto.role !== ROLES.ADMIN) || dto.isActive === false)
    if (losesAdmin) await this.assertAnotherActiveAdmin(id)

    const permissions = (dto.role ?? target.role) === ROLES.ADMIN ? [] : dto.permissions
    const user = await this.users.updateById(id, compact({ ...dto, name: dto.name?.trim(), permissions }))
    if (!user) throw new NotFoundException('Usuario', id)
    // Cambiar rol o desactivar cierra las sesiones abiertas del usuario
    if (dto.isActive === false || dto.role !== undefined) await this.users.incrementTokenVersion(id)
    return user
  }

  /** Asigna una contraseña nueva a otro usuario y cierra sus sesiones abiertas. */
  async setPassword(id: string, dto: SetPasswordDto, actor: AuthUser): Promise<void> {
    if (actor.id === id) throw new BadRequestException('Para tu propia contraseña usa "Cambiar mi contraseña"')
    const target = await this.getById(id)
    if (target.role === ROLES.ADMIN && actor.role !== ROLES.ADMIN) {
      throw new ForbiddenException('Solo un Administrador puede cambiar la contraseña de otro administrador')
    }
    await this.users.updateById(id, { passwordHash: await this.hasher.hash(dto.password) })
    await this.users.incrementTokenVersion(id)
  }

  async remove(id: string, actor: AuthUser): Promise<void> {
    if (actor.id === id) throw new BadRequestException('No puedes eliminar tu propia cuenta')
    const target = await this.getById(id)
    if (target.role === ROLES.ADMIN) {
      if (actor.role !== ROLES.ADMIN) throw new ForbiddenException('Solo un Administrador puede eliminar a otro administrador')
      await this.assertAnotherActiveAdmin(id)
    }
    if (await this.users.hasActivity(id)) {
      throw new ConflictException(
        'El usuario tiene registros a su nombre (bitácora, cosechas, jornadas, fotos…). Desactívalo en lugar de eliminarlo para conservar la trazabilidad',
      )
    }
    await this.users.deleteById(id)
  }

  private async assertAnotherActiveAdmin(excludeId: string): Promise<void> {
    const others = await this.users.count({ role: ROLES.ADMIN, isActive: true, _id: { $ne: excludeId } })
    if (others === 0) throw new BadRequestException('Debe quedar al menos un Administrador activo')
  }
}
