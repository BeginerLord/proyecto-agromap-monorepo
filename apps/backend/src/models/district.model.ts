import { Schema, model, type InferSchemaType } from 'mongoose'
import { toJSONPlugin } from './plugins/to-json.plugin.js'

/** Corregimientos donde están los predios. `key` evita duplicados escritos distinto (mayúsculas, tildes, espacios). */
const districtSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    key: { type: String, required: true, unique: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, collection: 'districts' },
)

districtSchema.plugin(toJSONPlugin)
districtSchema.set('toJSON', { ...districtSchema.get('toJSON'), transform: (_d: unknown, ret: Record<string, unknown>) => {
  delete ret._id
  delete ret.key
  return ret
} })

export type DistrictDocument = InferSchemaType<typeof districtSchema>
export const DistrictModel = model('District', districtSchema)
