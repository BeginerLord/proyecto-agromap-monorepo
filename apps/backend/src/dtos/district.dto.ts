import Type, { type Static } from 'typebox'
import { TimestampsDto } from './common.dto.js'

export const DistrictResponseDto = Type.Object({ id: Type.String(), name: Type.String(), ...TimestampsDto })
export const DistrictListResponseDto = Type.Object({ data: Type.Array(DistrictResponseDto) })

export const CreateDistrictDto = Type.Object(
  { name: Type.String({ minLength: 2, maxLength: 80, description: 'Nombre del corregimiento' }) },
  { additionalProperties: false },
)
export type CreateDistrictDto = Static<typeof CreateDistrictDto>
