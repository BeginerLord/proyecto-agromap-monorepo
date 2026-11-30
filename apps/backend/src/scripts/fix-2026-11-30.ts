/**
 * Corrección de datos pedida por el profesor (30/11/2026). Se ejecuta UNA vez sobre la base que ya
 * tiene cargado el Excel; no borra ni duplica nada y es idempotente (deja una marca en `migrations`).
 *
 *   pnpm --filter @agromap/backend fix:2026-11-30            aplica los cambios
 *   pnpm --filter @agromap/backend fix:2026-11-30 -- --dry   solo muestra lo que haría
 *
 * 1. Kilogramos por cultivo (campo nuevo `quantityKg`): berenjena 60 kg (dato real); el resto, valores
 *    estimados entre 50 y 80 kg (POR CONFIRMAR).
 * 2. Las cosechas del Excel (COS-2026-001…004) estaban en 0 kg: se les asigna los kg de su cultivo.
 * 3. Jornadas de entrega: las 35 descontaban 0,1 kg de una cosecha de pepino de ejemplo fechada el
 *    23/11/2026 (posterior a casi todas). Se devuelven esos kilos y cada jornada pasa a usar las cosechas
 *    que existían en su fecha: cada cosecha se reparte entre las jornadas de su ventana de cosecha
 *    (primera cosecha → fin de cosecha del lote), en proporción a los almuerzos entregados. Las jornadas
 *    anteriores a la primera cosecha registrada quedan sin cosecha (se abastecieron con otras fuentes).
 * 4. Los registros de bitácora de tipo «cosecha» se ligan a la cosecha de su cultivo (relación opcional).
 */
import mongoose, { Types } from 'mongoose'
import { env } from '../config/env.js'
import { CropModel, DistributionModel, FieldLogModel, HarvestModel } from '../models/index.js'

const MIGRATION_ID = '2026-11-30-correcciones-profesor'
const dry = process.argv.includes('--dry')

/** Kg por cultivo (id → kg). `confirmed` = dato entregado por el profesor. */
const CROP_KG: { id: string; label: string; kg: number; confirmed?: boolean }[] = [
  { id: '6b05126f6b7fd9210a27689c', label: 'Berenjena · Granja Doctora Pollo (AGR-2026-001)', kg: 60, confirmed: true },
  { id: '6b05126f6b7fd9210a27689d', label: 'Ají · Granja Doctora Pollo (AGR-2026-002)', kg: 50 },
  { id: '6b05126f6b7fd9210a27689e', label: 'Yuca · Granja Doctora Pollo (AGR-2026-003)', kg: 75 },
  { id: '6b05126f6b7fd9210a27689f', label: 'Pepino · Granja Doctora Pollo (AGR-2026-004)', kg: 70 },
  { id: '6b05126f6b7fd9210a2768a0', label: 'Habichuela · Granja Doctora Pollo (AGR-2026-005)', kg: 55 },
  { id: '6b05126f6b7fd9210a276893', label: 'Ají Dulce · Predio Martínez', kg: 55 },
  { id: '6b05126f6b7fd9210a276894', label: 'Pepino · Predio Martínez', kg: 65 },
  { id: '6b05126f6b7fd9210a276899', label: 'Habichuela · Predio Mateo Gómez', kg: 60 },
]

/** Cosechas del Excel que estaban en 0 kg. */
const EXCEL_HARVESTS = ['COS-2026-001', 'COS-2026-002', 'COS-2026-003', 'COS-2026-004']

const bogotaDay = (date: Date) => date.toLocaleDateString('en-CA', { timeZone: 'America/Bogota' })
const round2 = (n: number) => Math.round(n * 100) / 100

async function main() {
  await mongoose.connect(env.mongoUri)
  const db = mongoose.connection.db!
  const migrations = db.collection<{ _id: string; appliedAt: Date }>('migrations')
  if (await migrations.findOne({ _id: MIGRATION_ID })) {
    console.log(`ℹ️  ${MIGRATION_ID} ya se aplicó; no se hace nada.`)
    return
  }
  console.log(dry ? '🔎 Modo simulación (--dry): no se escribe nada\n' : '✍️  Aplicando correcciones\n')

  // 1. Kg por cultivo
  for (const crop of CROP_KG) {
    console.log(`Cultivo ${crop.label}: ${crop.kg} kg${crop.confirmed ? '' : ' (estimado, por confirmar)'}`)
    if (!dry) await CropModel.updateOne({ _id: crop.id }, { $set: { quantityKg: crop.kg } })
  }

  // 2. Kg de las cosechas del Excel = kg del cultivo
  const harvests = await HarvestModel.find({ 'traceability.code': { $in: EXCEL_HARVESTS } })
  const kgByCrop = new Map(CROP_KG.map((c) => [c.id, c.kg]))
  for (const harvest of harvests) {
    const kg = kgByCrop.get(String(harvest.crop))
    if (kg === undefined) throw new Error(`Sin kg para el cultivo de ${harvest.traceability?.code}`)
    harvest.quantityKg = kg
    harvest.availableKg = kg // se recalcula abajo con lo asignado a jornadas
    if (harvest.traceability) harvest.traceability.recordStatus = 'to_verify'
  }

  // 3. Reasignación de jornadas
  const crops = await CropModel.find({ _id: { $in: harvests.map((h) => h.crop) } })
  const endByCrop = new Map(crops.map((c) => [String(c._id), c.traceability?.harvestEndAt ?? null]))
  const distributions = await DistributionModel.find().sort({ date: 1, createdAt: 1 })

  // Devolver lo que las jornadas descontaban (cosecha de pepino de ejemplo)
  const released = new Map<string, number>()
  for (const d of distributions) {
    for (const item of d.items) released.set(String(item.harvest), (released.get(String(item.harvest)) ?? 0) + item.quantityKg)
  }

  const newItems = new Map<string, { harvest: Types.ObjectId; species: string; quantityKg: number }[]>()
  for (const d of distributions) newItems.set(String(d._id), [])

  const speciesByCrop = new Map(crops.map((c) => [String(c._id), c.species]))
  for (const harvest of harvests) {
    const from = bogotaDay(harvest.harvestedAt)
    const endAt = endByCrop.get(String(harvest.crop))
    const to = endAt ? bogotaDay(endAt) : '9999-12-31'
    const window = distributions.filter((d) => bogotaDay(d.date) >= from && bogotaDay(d.date) <= to)
    const totalLunches = window.reduce((sum, d) => sum + d.beneficiaries, 0)
    if (!window.length || totalLunches === 0) continue

    let assigned = 0
    window.forEach((d, i) => {
      const share = i === window.length - 1 ? round2(harvest.quantityKg - assigned) : round2((harvest.quantityKg * d.beneficiaries) / totalLunches)
      assigned = round2(assigned + share)
      newItems.get(String(d._id))!.push({ harvest: harvest._id, species: speciesByCrop.get(String(harvest.crop))!, quantityKg: share })
    })
    harvest.availableKg = round2(harvest.quantityKg - assigned)
    console.log(`Cosecha ${harvest.traceability?.code} (${speciesByCrop.get(String(harvest.crop))}, ${harvest.quantityKg} kg): ${window.length} jornadas entre ${from} y ${endAt ? to : 'hoy'}`)
  }

  console.log('\nJornadas:')
  for (const d of distributions) {
    const items = newItems.get(String(d._id))!
    const totalKg = round2(items.reduce((sum, i) => sum + i.quantityKg, 0))
    console.log(`  ${bogotaDay(d.date)} · ${d.beneficiaries} almuerzos · ${items.length ? items.map((i) => `${i.species} ${i.quantityKg} kg`).join(', ') : 'sin cosecha del proyecto'}`)
    if (!dry) await DistributionModel.updateOne({ _id: d._id }, { $set: { items, totalKg } })
  }

  if (!dry) {
    for (const [harvestId, kg] of released) {
      if (harvests.some((h) => String(h._id) === harvestId)) continue // las del Excel ya se recalcularon
      await HarvestModel.updateOne({ _id: harvestId }, { $inc: { availableKg: kg } })
      // Corrige el error de coma flotante acumulado (31,0999…) sin pasar del total cosechado
      const h = await HarvestModel.findById(harvestId)
      if (h) await HarvestModel.updateOne({ _id: harvestId }, { $set: { availableKg: Math.min(h.quantityKg, round2(h.availableKg)) } })
    }
    for (const harvest of harvests) await harvest.save()
  }
  console.log(`\nKilos devueltos a la cosecha de ejemplo: ${[...released.values()].map(round2).join(', ')} kg`)

  // 4. Bitácora de tipo cosecha → su cosecha
  let linked = 0
  for (const harvest of harvests) {
    const filter = { crop: harvest.crop, type: 'harvest' as const, $or: [{ harvest: null }, { harvest: { $exists: false } }] }
    linked += await FieldLogModel.countDocuments(filter)
    if (!dry) await FieldLogModel.updateMany(filter, { $set: { harvest: harvest._id } })
  }
  console.log(`Registros de bitácora ligados a su cosecha: ${linked}`)

  if (!dry) await migrations.insertOne({ _id: MIGRATION_ID, appliedAt: new Date() })
  console.log(dry ? '\n(simulación terminada)' : '\n✅ Correcciones aplicadas')
}

main()
  .catch((error) => {
    console.error('❌ Error', error)
    process.exitCode = 1
  })
  .finally(() => mongoose.disconnect())
