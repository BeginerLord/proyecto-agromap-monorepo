import Type, { type Static } from 'typebox'
import { PERMISSION_VALUES } from '../constants/permissions.js'
import { ROLE_VALUES } from '../constants/roles.js'
import { DateTime, Paginated, PaginationQueryDto, StringEnum, TimestampsDto } from './common.dto.js'

export const RoleDto = StringEnum(ROLE_VALUES)
export const PermissionDto = StringEnum(PERMISSION_VALUES)
const Permissions = Type.Array(PermissionDto, { uniqueItems: true, maxItems: PERMISSION_VALUES.length })

/** Contraseñas nuevas: 10 a 72 caracteres, con al menos una letra y un número. */
export const NewPassword = Type.String({
  minLength: 10,
  maxLength: 72,
  pattern: '^(?=.*[A-Za-zÁÉÍÓÚáéíóúÑñ])(?=.*\\d).+$',
  description: 'Entre 10 y 72 caracteres, con al menos una letra y un número',
})

export const UserResponseDto = Type.Object({
  id: Type.String(),
  name: Type.String(),
  email: Type.String(),
  role: RoleDto,
  isActive: Type.Boolean(),
  permissions: Type.Array(PermissionDto),
  lastLoginAt: Type.Optional(DateTime),
  ...TimestampsDto,
})

export const UserListResponseDto = Paginated(UserResponseDto)

export const UserQueryDto = Type.Object({
  ...PaginationQueryDto.properties,
  role: Type.Optional(RoleDto),
})
export type UserQueryDto = Static<typeof UserQueryDto>

export const UpdateUserDto = Type.Object(
  {
    name: Type.Optional(Type.String({ minLength: 2, maxLength: 120 })),
    role: Type.Optional(RoleDto),
    isActive: Type.Optional(Type.Boolean()),
    /** Solo un Administrador puede cambiar permisos. */
    permissions: Type.Optional(Permissions),
  },
  { additionalProperties: false, minProperties: 1 },
)
export type UpdateUserDto = Static<typeof UpdateUserDto>

export const CreateUserDto = Type.Object(
  {
    name: Type.String({ minLength: 2, maxLength: 120 }),
    email: Type.String({ format: 'email', maxLength: 160 }),
    role: RoleDto,
    password: NewPassword,
    permissions: Type.Optional(Permissions),
  },
  { additionalProperties: false },
)
export type CreateUserDto = Static<typeof CreateUserDto>

export const SetPasswordDto = Type.Object({ password: NewPassword }, { additionalProperties: false })
export type SetPasswordDto = Static<typeof SetPasswordDto>

export const ChangeOwnPasswordDto = Type.Object(
  { currentPassword: Type.String({ minLength: 1, maxLength: 72 }), newPassword: NewPassword },
  { additionalProperties: false },
)
export type ChangeOwnPasswordDto = Static<typeof ChangeOwnPasswordDto>
