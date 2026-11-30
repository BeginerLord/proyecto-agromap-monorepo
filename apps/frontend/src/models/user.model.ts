import type { Permission } from '@/constants/permissions'
import type { Role } from '@/constants/roles'
import type { ISODate, PaginationQuery, Timestamps } from './common.model'

export interface User extends Timestamps {
  id: string
  name: string
  email: string
  role: Role
  isActive: boolean
  /** Permisos delegados (el Administrador los tiene todos). */
  permissions: Permission[]
  lastLoginAt?: ISODate
}

export interface LoginPayload {
  email: string
  password: string
}

export interface RegisterPayload extends LoginPayload {
  name: string
}

export interface UpdateUserPayload {
  name?: string
  role?: Role
  isActive?: boolean
  permissions?: Permission[]
}

export interface CreateUserPayload {
  name: string
  email: string
  role: Role
  password: string
  permissions?: Permission[]
}

export interface ChangeOwnPasswordPayload {
  currentPassword: string
  newPassword: string
}

export interface District {
  id: string
  name: string
}

export interface UserQuery extends PaginationQuery {
  role?: Role
}
