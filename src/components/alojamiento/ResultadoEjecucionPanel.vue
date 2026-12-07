<script setup lang="ts">
import type { ResultadoEjecucion } from '@/types/alojamiento'
import { computed, ref } from 'vue'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatNumber } from '@/lib/format'
import { AlertCircleIcon, ClockIcon, LockKeyholeIcon, RefreshCwIcon, SearchIcon, UsersIcon } from '@lucide/vue'
import KpiCard from '@/components/infraestructura/KpiCard.vue'
import PaginacionLista from '@/components/alojamiento/PaginacionLista.vue'

const TAMANO_PAGINA = 10

const props = withDefaults(
  defineProps<{ resultado: ResultadoEjecucion | null; ejecutando?: boolean; compact?: boolean }>(),
  { ejecutando: false, compact: false },
)

const busqueda = ref('')
const paginaNo = ref(1)
const paginaOmitidos = ref(1)
const noAlojadosFiltrados = computed(() => {
  const texto = busqueda.value.toLowerCase()
  if (!texto) return props.resultado?.noAlojados ?? []
  return (props.resultado?.noAlojados ?? []).filter(
    (n) => n.estudiante.toLowerCase().includes(texto) || n.motivo.toLowerCase().includes(texto) || n.detalle.toLowerCase().includes(texto),
  )
})
const noAlojadosVisibles = computed(() =>
  noAlojadosFiltrados.value.slice((paginaNo.value - 1) * TAMANO_PAGINA, paginaNo.value * TAMANO_PAGINA),
)
const omitidosVisibles = computed(() =>
  (props.resultado?.omitidos ?? []).slice(
    (paginaOmitidos.value - 1) * TAMANO_PAGINA,
    paginaOmitidos.value * TAMANO_PAGINA,
  ),
)

function reiniciarPaginaNo() {
  paginaNo.value = 1
}

function varianteEstado(estado: string) {
  const e = estado.toLowerCase()
  if (e.includes('ok') || e.includes('exito') || e.includes('optimal')) return 'default'
  if (e.includes('error') || e.includes('fail') || e.includes('infeasible')) return 'destructive'
  return 'secondary'
}
</script>

<template>
  <div v-if="!resultado" class="flex flex-col items-center gap-2 py-6 text-center">
    <p class="text-muted-foreground text-sm">Sin resultados de ejecución.</p>
  </div>

  <div v-else class="space-y-4">
    <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      <KpiCard label="Alojados" :value="formatNumber(resultado.alojados)" :icon="UsersIcon" tono="emerald" />
      <KpiCard label="No alojados" :value="formatNumber(resultado.noAlojados.length)" :icon="AlertCircleIcon" tono="amber" />
      <KpiCard label="Fijadas" :value="formatNumber(resultado.fijadas)" :icon="LockKeyholeIcon" tono="sky" />
      <KpiCard label="Tiempo" :value="`${resultado.tiempoSegundos.toFixed(1)} s`" :icon="ClockIcon" tono="primary" />
      <KpiCard label="Relajadas" :value="formatNumber(resultado.restriccionesRelajadas.length)" :icon="RefreshCwIcon" tono="primary" />
    </div>

    <div class="flex flex-wrap items-center gap-3">
      <span class="text-xs font-medium text-muted-foreground">Solver:</span>
      <Badge :variant="varianteEstado(resultado.estadoSolver)">{{ resultado.estadoSolver }}</Badge>
      <span v-if="compact" class="text-xs text-muted-foreground">Candidatos: {{ formatNumber(resultado.candidatos) }} · No alojados: {{ formatNumber(resultado.noAlojados.length) }} · Omitidos: {{ formatNumber(resultado.omitidos.length) }}</span>
    </div>
    <p v-if="compact" class="text-xs text-muted-foreground">Los listados detallados se muestran paginados más abajo para evitar sobrecarga.</p>

    <Card v-if="!compact && (resultado.noAlojados.length || busqueda)">
      <CardHeader class="flex flex-row items-center justify-between gap-2">
        <CardTitle>No alojados</CardTitle>
        <div class="relative md:w-64">
          <SearchIcon class="text-muted-foreground pointer-events-none absolute left-2.5 top-2.5 size-4" />
          <Input v-model="busqueda" class="pl-8 w-full" placeholder="Buscar estudiante o motivo..." @input="reiniciarPaginaNo" />
        </div>
      </CardHeader>
      <CardContent>
        <div v-if="!noAlojadosFiltrados.length" class="py-4 text-center text-xs text-muted-foreground">
          {{ busqueda ? `Sin resultados para "${busqueda}".` : 'Todos los candidatos fueron alojados.' }}
        </div>
        <template v-else>
          <Table>
            <TableHeader><TableRow><TableHead>Estudiante</TableHead><TableHead>Motivo</TableHead><TableHead>Detalle</TableHead><TableHead class="w-28">¿Relajando?</TableHead></TableRow></TableHeader>
            <TableBody>
              <TableRow v-for="n in noAlojadosVisibles" :key="n.estudianteId" :class="n.seResolveriaRelajando ? 'bg-amber-50' : ''">
                <TableCell class="font-medium">{{ n.estudiante }}</TableCell>
                <TableCell class="text-sm">{{ n.motivo }}</TableCell>
                <TableCell class="text-sm text-muted-foreground">{{ n.detalle }}</TableCell>
                <TableCell class="text-center"><Badge :variant="n.seResolveriaRelajando ? 'outline' : 'secondary'" class="text-xs">{{ n.seResolveriaRelajando ? 'Sí' : 'No' }}</Badge></TableCell>
              </TableRow>
            </TableBody>
          </Table>
          <PaginacionLista
            v-model:pagina="paginaNo"
            :total="noAlojadosFiltrados.length"
            :tamano="TAMANO_PAGINA"
          />
        </template>
      </CardContent>
    </Card>

    <Card v-if="!compact && resultado.omitidos.length">
      <CardHeader><CardTitle>Omitidos</CardTitle><CardDescription>Estudiantes que no entraron en la asignación.</CardDescription></CardHeader>
      <CardContent class="space-y-2">
        <div
          v-for="o in omitidosVisibles"
          :key="o.estudianteId"
          class="grid grid-cols-1 gap-1 rounded border bg-muted/50 p-2 text-sm sm:grid-cols-[minmax(0,1.2fr)_10rem_minmax(0,2fr)] sm:items-center sm:gap-3"
        >
          <span class="truncate font-medium">{{ o.estudiante }}</span>
          <Badge variant="outline" class="justify-self-start text-xs">{{ o.motivo }}</Badge>
          <span class="text-xs text-muted-foreground sm:truncate">{{ o.detalle }}</span>
        </div>
        <PaginacionLista
          v-model:pagina="paginaOmitidos"
          :total="resultado.omitidos.length"
          :tamano="TAMANO_PAGINA"
        />
      </CardContent>
    </Card>

    <Card v-if="resultado.metricas.length">
      <CardHeader><CardTitle>Métricas de preferencia</CardTitle></CardHeader>
      <CardContent class="grid gap-2 sm:grid-cols-3">
        <div v-for="m in resultado.metricas" :key="m.preferencia" class="rounded border bg-muted/50 p-2 text-sm">
          <div class="text-xs text-muted-foreground">{{ m.preferencia }}</div>
          <div class="font-semibold">{{ m.valor }}</div>
        </div>
      </CardContent>
    </Card>
  </div>
</template>
