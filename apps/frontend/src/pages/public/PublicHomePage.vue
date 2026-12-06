<script setup lang="ts">
import { onMounted, ref, shallowRef } from 'vue'
import { useRouter } from 'vue-router'
import PlotMap, { type MapPlot } from '@/components/map/PlotMap.vue'
import CommentList from '@/components/public/CommentList.vue'
import DistributionStory from '@/components/public/DistributionStory.vue'
import PhotoGallery from '@/components/public/PhotoGallery.vue'
import PublicPlotCard from '@/components/public/PublicPlotCard.vue'
import VideoShowcase from '@/components/public/VideoShowcase.vue'
import { BaseButton } from '@/components/ui'
import { ROUTE_NAMES } from '@/constants'
import type { PublicComment, PublicDistribution, PublicMedia, PublicOverview, PublicPlot } from '@/models'
import { publicService } from '@/services'
import { formatKg, formatNumber, formatRelativeDays, formatShortDate } from '@/utils/format'

const router = useRouter()
const overview = ref<PublicOverview | null>(null)
const plots = shallowRef<PublicPlot[]>([])
const distributions = shallowRef<PublicDistribution[]>([])
const photos = shallowRef<PublicMedia[]>([])
const comments = shallowRef<PublicComment[]>([])

const phases = [
  {
    name: 'Análisis',
    text: 'Diagnóstico técnico y social de los predios y de la población estudiantil: caracterización del suelo, el agua y el uso anterior, y encuestas a propietarios y estudiantes.',
  },
  {
    name: 'Diseño y desarrollo',
    text: 'Planeación de la siembra con acompañamiento agronómico y construcción de la plataforma por entregas cortas, validadas con la comunidad.',
  },
  {
    name: 'Protección y mantenimiento',
    text: 'Seguimiento con bitácoras, reportes y encuestas; respaldo de los datos, seguridad de las cuentas y mejora continua del aplicativo.',
  },
]

const cycle = ['Predio', 'Cultivo', 'Bitácora', 'Cosecha']

const openPlot = (plot: MapPlot) => router.push({ name: ROUTE_NAMES.PUBLIC_PLOT, params: { id: plot.id } })

onMounted(async () => {
  const [o, p, d, g, c] = await Promise.allSettled([
    publicService.overview(),
    publicService.plots(),
    publicService.distributions({ limit: 2 }),
    publicService.gallery(8),
    publicService.comments({ limit: 3 }),
  ])
  if (o.status === 'fulfilled') overview.value = o.value
  if (p.status === 'fulfilled') plots.value = p.value
  if (d.status === 'fulfilled') distributions.value = d.value.data
  if (g.status === 'fulfilled') photos.value = g.value
  if (c.status === 'fulfilled') comments.value = c.value.data
})
</script>

<template>
  <div class="home">
    <!-- Hero -->
    <section class="hero">
      <div class="hero__copy">
        <span class="eyebrow">Seguridad alimentaria estudiantil · Cereté</span>
        <h1>Cosechas periurbanas para el desarrollo y la sostenibilidad alimentaria.</h1>
        <p class="muted">
          AgroMap-Cereté documenta los cultivos de ciclo corto de Martínez y Mateo Gómez y las jornadas de entrega
          de almuerzos del Centro Tutorial Cereté, que se realizan entre semana y los fines de semana.
        </p>
        <div class="row row--wrap">
          <BaseButton icon="map" @click="router.push({ name: ROUTE_NAMES.PUBLIC_PLOTS })">Ver los predios</BaseButton>
          <BaseButton variant="secondary" icon="users" @click="router.push({ name: ROUTE_NAMES.PUBLIC_EXPERIENCES })">
            Comparte tu experiencia
          </BaseButton>
        </div>
      </div>
      <div class="hero__art" aria-hidden="true">
        <div class="hero__sun" />
        <div class="hero__leaf" />
        <svg viewBox="0 0 400 300" class="hero__fields">
          <path d="M0 190 C90 150 170 220 260 180 S380 150 400 160 V300 H0 Z" fill="var(--leaf-300)" />
          <path d="M0 230 C100 200 190 260 290 222 S390 205 400 210 V300 H0 Z" fill="var(--leaf-600)" />
          <path d="M0 262 C120 240 220 290 320 262 S395 252 400 254 V300 H0 Z" fill="var(--leaf-800)" />
        </svg>
      </div>
    </section>

    <!-- Indicadores -->
    <section v-if="overview" class="stats" aria-label="Indicadores del proyecto">
      <div class="stat"><strong class="num">{{ overview.plots }}</strong><span>predios periurbanos</span></div>
      <div class="stat"><strong class="num">{{ overview.activeCrops }}</strong><span>cultivos en marcha</span></div>
      <div class="stat"><strong class="num">{{ formatKg(overview.harvestedKg) }}</strong><span>cosechados</span></div>
      <div class="stat"><strong class="num">{{ formatNumber(overview.beneficiaries) }}</strong><span>almuerzos entregados</span></div>
    </section>

    <!-- Quiénes somos -->
    <section id="nosotros" class="section">
      <header class="section__head">
        <div>
          <span class="eyebrow">Quiénes somos</span>
          <h2>Misión, visión y metodología</h2>
        </div>
      </header>
      <div class="pair">
        <section class="block block--mission">
          <span class="eyebrow">Misión</span>
          <p>
            AgroMap-Cereté es una empresa de tecnología agrícola que ofrece a productores, asociaciones y
            organizaciones del sector agroalimentario una plataforma georreferenciada para la gestión de predios
            periurbanos de pequeña escala en Cereté, Córdoba. Integramos el monitoreo de variables de suelo y clima y
            el registro trazable de la producción con evidencia fotográfica, para que nuestros aliados mejoren el
            rendimiento de sus cultivos y vinculen su cosecha con programas de apoyo alimentario, como el de los
            estudiantes del Centro Tutorial Cereté, de la Universidad de Cartagena.
          </p>
        </section>

        <section class="block block--vision">
          <span class="eyebrow">Visión</span>
          <p>
            Para 2032, AgroMap-Cereté será la empresa de tecnología agrícola de referencia en el Caribe colombiano
            para la gestión georreferenciada y la trazabilidad de predios periurbanos de pequeña escala. Seremos
            reconocidos por integrar sensores de suelo y clima en terreno, alertas agronómicas automáticas y
            analítica de datos productivos, que permitan a nuestros aliados aumentar el rendimiento de sus cultivos,
            usar el agua de forma más eficiente y consolidar cadenas de suministro cortas vinculadas a programas de
            seguridad alimentaria.
          </p>
        </section>
      </div>

      <section class="block">
        <span class="eyebrow">Metodología del negocio</span>
        <p>
          AgroMap-Cereté se desarrolla bajo un enfoque iterativo e incremental, organizado en tres fases (análisis,
          diseño y desarrollo, y protección y mantenimiento), y opera mediante un ciclo de registro georreferenciado
          de predios, cultivos, bitácora y cosecha con evidencia fotográfica.
        </p>

        <ol class="phases">
          <li v-for="(phase, i) in phases" :key="phase.name" class="phase">
            <span class="phase__num">{{ i + 1 }}</span>
            <div>
              <h3>{{ phase.name }}</h3>
              <p class="muted">{{ phase.text }}</p>
            </div>
          </li>
        </ol>

        <div class="cycle" aria-label="Ciclo de registro georreferenciado">
          <template v-for="(step, i) in cycle" :key="step">
            <span class="cycle__step">{{ step }}</span>
            <span v-if="i < cycle.length - 1" class="cycle__arrow" aria-hidden="true">→</span>
          </template>
          <span class="cycle__note muted">con evidencia fotográfica en cada paso</span>
        </div>
      </section>

      <section class="block">
        <span class="eyebrow">Metodología</span>
        <p>
          El equipo trabaja con metodologías ágiles (Scrum y Lean UX): entregas cortas, validación constante con la
          comunidad y un producto mínimo viable que evoluciona con lo que piden los usuarios. En campo, el piloto sigue
          un enfoque mixto y participativo: diagnóstico técnico y social, planeación e implementación de la siembra, y
          seguimiento y evaluación con bitácoras, reportes en AgroMap y encuestas. El proyecto es también un espacio
          formativo: los estudiantes aprenden construyendo software real para un problema real.
        </p>
      </section>
    </section>

    <!-- Videos -->
    <section id="videos" class="section">
      <header class="section__head">
        <div>
          <span class="eyebrow">Resultado final</span>
          <h2>Videos del proyecto</h2>
        </div>
      </header>
      <VideoShowcase />
    </section>

    <!-- Mapa + próximas cosechas -->
    <section class="section">
      <header class="section__head">
        <div>
          <span class="eyebrow">Puntos periurbanos</span>
          <h2>Dónde sembramos</h2>
        </div>
        <RouterLink :to="{ name: ROUTE_NAMES.PUBLIC_PLOTS }">Ver todos →</RouterLink>
      </header>
      <div class="map-grid">
        <PlotMap :plots="plots" height="380px" @select="openPlot" />
        <div class="upcoming">
          <h4>Próximas cosechas</h4>
          <ul v-if="overview?.upcomingHarvests.length">
            <li v-for="h in overview.upcomingHarvests" :key="`${h.species}-${h.expectedHarvestAt}`">
              <span class="upcoming__date num">{{ formatShortDate(h.expectedHarvestAt) }}</span>
              <span>
                <strong>{{ h.species }}</strong>
                <small class="faint">{{ h.plot.name }} · {{ formatRelativeDays(h.expectedHarvestAt) }}</small>
              </span>
            </li>
          </ul>
          <p v-else class="faint">Las próximas cosechas aparecerán aquí.</p>
        </div>
      </div>
      <div class="grid plot-grid">
        <PublicPlotCard v-for="plot in plots.slice(0, 3)" :key="plot.id" :plot="plot" />
      </div>
    </section>

    <!-- Evidencias -->
    <section class="section">
      <header class="section__head">
        <div>
          <span class="eyebrow">Evidencias</span>
          <h2>Así van los cultivos</h2>
        </div>
      </header>
      <PhotoGallery :photos="photos" :columns="4" empty-text="Pronto publicaremos fotos de los cultivos" />
    </section>

    <!-- Jornadas -->
    <section class="section">
      <header class="section__head">
        <div>
          <span class="eyebrow">Apoyo alimentario</span>
          <h2>Últimas jornadas de entrega</h2>
        </div>
        <RouterLink :to="{ name: ROUTE_NAMES.PUBLIC_DISTRIBUTIONS }">Ver todas →</RouterLink>
      </header>
      <div v-if="distributions.length" class="stack">
        <DistributionStory v-for="d in distributions" :key="d.id" :distribution="d" compact />
      </div>
      <p v-else class="faint">Aún no hay jornadas registradas.</p>
    </section>

    <!-- Experiencias -->
    <section class="section">
      <header class="section__head">
        <div>
          <span class="eyebrow">Voces de la comunidad</span>
          <h2>Experiencias</h2>
        </div>
        <RouterLink :to="{ name: ROUTE_NAMES.PUBLIC_EXPERIENCES }">Contar la mía →</RouterLink>
      </header>
      <CommentList :comments="comments" />
    </section>
  </div>
</template>

<style scoped>
.home {
  display: flex;
  flex-direction: column;
  gap: var(--space-12);
}
.hero {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
  gap: var(--space-8);
  align-items: center;
  padding: var(--space-8) 0;
}
.hero__copy {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}
.hero__copy h1 {
  font-size: clamp(2rem, 1.3rem + 2.6vw, 3.2rem);
  line-height: 1.1;
}
.hero__copy p {
  font-size: var(--text-lg);
  max-width: 560px;
}
.hero__art {
  position: relative;
  aspect-ratio: 4 / 3;
  border-radius: var(--radius-leaf);
  background: var(--leaf-100);
  overflow: hidden;
}
.hero__sun {
  position: absolute;
  top: 14%;
  right: 16%;
  width: 22%;
  aspect-ratio: 1;
  border-radius: 50%;
  background: var(--sun-500);
}
.hero__leaf {
  position: absolute;
  top: 12%;
  left: 14%;
  width: 26%;
  aspect-ratio: 1;
  border-radius: 0 70% 0 70%;
  background: var(--leaf-700);
}
.hero__fields {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  background: var(--surface);
  overflow: hidden;
}
.stat {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: var(--space-6);
}
.stat + .stat {
  border-left: 1px solid var(--line);
}
.stat strong {
  font-family: var(--font-display);
  font-size: var(--text-3xl);
  color: var(--leaf-700);
  line-height: 1.1;
}
.stat span {
  color: var(--ink-2);
  font-size: var(--text-sm);
}
.section {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}
.section__head {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: var(--space-4);
}
.section__head a {
  font-weight: 600;
  font-size: var(--text-sm);
}
.map-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr);
  gap: var(--space-5);
}
.upcoming {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-5);
  border-radius: var(--radius-leaf);
  background: var(--surface);
  border: 1px solid var(--line);
}
.upcoming ul {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}
.upcoming li {
  display: flex;
  gap: var(--space-3);
  align-items: center;
}
.upcoming li > span:last-child {
  display: flex;
  flex-direction: column;
}
.upcoming__date {
  min-width: 64px;
  padding: var(--space-1) var(--space-2);
  border-radius: var(--radius-sm);
  background: var(--sun-100);
  color: var(--sun-700);
  font-size: var(--text-sm);
  font-weight: 700;
  text-align: center;
}
.plot-grid {
  grid-template-columns: repeat(auto-fill, minmax(min(300px, 100%), 1fr));
}
.pair {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-6);
}
.block {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-6);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
}
.block p {
  margin: 0;
  line-height: 1.65;
  max-width: 75ch;
}
.block--mission {
  border-top: 4px solid var(--leaf-700);
}
.block--vision {
  border-top: 4px solid var(--sun-500);
}
.phases {
  list-style: none;
  margin: var(--space-2) 0 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-4);
}
.phase {
  display: flex;
  gap: var(--space-3);
  padding: var(--space-4);
  background: var(--leaf-50);
  border-radius: var(--radius-md);
}
.phase h3 {
  margin: 0 0 var(--space-1);
  font-size: var(--text-md);
}
.phase p {
  font-size: var(--text-sm);
}
.phase__num {
  flex: none;
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: var(--radius-pill);
  background: var(--leaf-700);
  color: #fff;
  font-weight: 600;
  font-size: var(--text-sm);
}
.cycle {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  margin-top: var(--space-2);
}
.cycle__step {
  padding: var(--space-1) var(--space-4);
  border-radius: var(--radius-pill);
  background: var(--leaf-100);
  color: var(--leaf-800);
  font-weight: 600;
  font-size: var(--text-sm);
}
.cycle__arrow {
  color: var(--ink-3);
}
.cycle__note {
  font-size: var(--text-sm);
  margin-left: var(--space-2);
}
@media (max-width: 900px) {
  .hero,
  .map-grid,
  .pair,
  .phases {
    grid-template-columns: 1fr;
  }
  .hero {
    padding: var(--space-4) 0;
  }
  .hero__art {
    aspect-ratio: 16 / 7;
  }
  .stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .stat:nth-child(3) {
    border-left: 0;
  }
  .stat:nth-child(n + 3) {
    border-top: 1px solid var(--line);
  }
}
</style>
