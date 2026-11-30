import Type, { type Static } from 'typebox'
import { DateTime, DateTimeInput, ObjectId, Paginated, PaginationQueryDto, TimestampsDto, UserRefDto } from './common.dto.js'

export const CreateDistributionDto = Type.Object(
  {
    date: DateTimeInput,
    title: Type.Optional(Type.String({ maxLength: 120 })),
    items: Type.Array(
      Type.Object({ harvestId: ObjectId, quantityKg: Type.Number({ exclusiveMinimum: 0 }) }, { additionalProperties: false }),
      // Puede ir vacío: hay jornadas que no se abastecieron con cosechas registradas del proyecto
      { minItems: 0, maxItems: 50 },
    ),
    beneficiaries: Type.Integer({ minimum: 0 }),
    notes: Type.Optional(Type.String({ maxLength: 1000 })),
  },
  { additionalProperties: false },
)
export type CreateDistributionDto = Static<typeof CreateDistributionDto>

export const UpdateDistributionDto = Type.Partial(CreateDistributionDto, {
  additionalProperties: false,
  minProperties: 1,
})
export type UpdateDistributionDto = Static<typeof UpdateDistributionDto>

export const DistributionQueryDto = Type.Object({
  ...PaginationQueryDto.properties,
  from: Type.Optional(DateTimeInput),
  to: Type.Optional(DateTimeInput),
  /** Solo las jornadas abastecidas con esta cosecha. */
  harvestId: Type.Optional(ObjectId),
})
export type DistributionQueryDto = Static<typeof DistributionQueryDto>

export const DistributionResponseDto = Type.Object({
  id: Type.String(),
  date: DateTime,
  title: Type.String(),
  items: Type.Array(Type.Object({ harvest: Type.String(), species: Type.String(), quantityKg: Type.Number() })),
  totalKg: Type.Number(),
  /** Almuerzos entregados en la jornada. */
  beneficiaries: Type.Integer(),
  notes: Type.Optional(Type.String()),
  createdBy: UserRefDto,
  ...TimestampsDto,
})

export const DistributionListResponseDto = Paginated(DistributionResponseDto)
