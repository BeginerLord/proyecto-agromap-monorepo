import type { UserRef } from '../common/ref.interface.js'

export interface DistributionItem {
  harvest: string
  species: string
  quantityKg: number
}

/** Jornada de entrega de almuerzos (cualquier día de la semana); `beneficiaries` = almuerzos entregados. */
export interface Distribution {
  id: string
  date: Date
  title: string
  items: DistributionItem[]
  totalKg: number
  beneficiaries: number
  notes?: string
  createdBy: UserRef
  createdAt: Date
  updatedAt: Date
}
