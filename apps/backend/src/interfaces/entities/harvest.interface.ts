import type { HarvestQuality } from '../../constants/domain.js'
import type { CropRef, PlotRef, UserRef } from '../common/ref.interface.js'
import type { RecordTraceability } from './traceability.interface.js'

export interface Harvest {
  id: string
  crop: CropRef
  plot: PlotRef
  harvestedAt: Date
  quantityKg: number
  /** Kilos aún disponibles para distribuir en las jornadas de entrega. */
  availableKg: number
  quality: HarvestQuality
  notes?: string
  registeredBy: UserRef
  traceability?: RecordTraceability
  createdAt: Date
  updatedAt: Date
}
