<script setup lang="ts">
import type { PeriodoLeer, PlanLeer } from '@/types/planificacion'
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  CalendarDaysIcon,
  CheckCircle2Icon,
  ListChecksIcon,
  LoaderCircleIcon,
  LockIcon,
  PlayIcon,
  RefreshCwIcon,
} from '@lucide/vue'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import NavegacionPasos, { type PasoNavegacion } from '@/components/alojamiento/NavegacionPasos.vue'
import PlanificarTab from '@/components/planificacion/PlanificarTab.vue'
import GenerarTab from '@/components/planificacion/GenerarTab.vue'
import RevisarTab from '@/components/planificacion/RevisarTab.vue'
import SeguimientoTab from '@/components/planificacion/SeguimientoTab.vue'
import {
  leerPeriodo,
  listarPlanes,
  publicarPeriodo,
} from '@/services/planificacion'
import { formatDate } from '@/lib/format'
import {
  etiquetaEstadoPeriodo,
  puedePublicarPeriodo,
  varianteEstadoPeriodo,
} from '@/lib/planificacion'
import { toast } from 'vue-sonner'

const route = useRoute()
const router = useRouter()

const periodo = ref<PeriodoLeer | null>(null)
const planes = ref<PlanLeer[]>([])
const cargando = ref(true)
const error = ref('')
const pasoActivo = ref('planificar')
const publicarAbierto = ref(false)
const publicando = ref(false)

const pasosVisitados = reactive(new Set<string>())
watch(pasoActivo, (id) => pasosVisitados.add(id), { flush: 'sync' })

const periodoId = computed(() => Number(route.params.periodoId))

const pasos = computed<PasoNavegacion[]>(() => {
  const estado = periodo.value?.estado ?? 'BORRADOR'
  const publicado = estado === 'PUBLICADO' || estado === 'CERRADO'
  const cerrado = estado === 'CERRADO'
  const conOcurrencias = (periodo.value?.ocurrencias ?? 0) > 0
  return [
    {
      id: 'planificar',
      titulo: 'Planificar',
      subtitulo: 'Planes y reglas',
      icono: ListChecksIcon,
      completado: (periodo.value?.planes ?? 0) > 0,
    },
    {
      id: 'generar',
      titulo: 'Generar',
      subtitulo: 'Ocurrencias y asignaciones',
      icono: PlayIcon,
      completado: conOcurrencias,
    },
    {
      id: 'revisar',
      titulo: 'Revisar y publicar',
      subtitulo: 'Ajustes y publicación',
      icono: CalendarDaysIcon,
      completado: publicado,
      deshabilitado: !conOcurrencias,
    },
    {
      id: 'seguimiento',
      titulo: 'Seguimiento y cierre',
      subtitulo: 'Cumplimiento',
      icono: LockIcon,
      completado: cerrado,
      deshabilitado: !publicado,
    },
  ]
})

function pasoInicial(actual: PeriodoLeer): string {
  if (actual.estado === 'CERRADO') return 'seguimiento'
  if (actual.estado === 'PUBLICADO') return actual.ocurrencias > 0 ? 'revisar' : 'generar'
  return 'planificar'
}

function irAPaso(id: string) {
  if (pasos.value.some((paso) => paso.id === id && paso.deshabilitado)) return
  pasoActivo.value = id
}

async function irARevisar() {
  await alActualizarPlanificacion()
  irAPaso('revisar')
}

async function cargar() {
  cargando.value = true
  error.value = ''
  try {
    const encontrado = await leerPeriodo(periodoId.value)
    periodo.value = encontrado
    planes.value = await listarPlanes(encontrado.id)
    pasosVisitados.clear()
    pasoActivo.value = pasoInicial(encontrado)
    pasosVisitados.add(pasoActivo.value)
  } catch (caught) {
    periodo.value = null
    error.value =
      caught instanceof Error ? caught.message : 'No se pudo cargar el período.'
  } finally {
    cargando.value = false
  }
}

async function recargarPeriodo() {
  try {
    periodo.value = await leerPeriodo(periodoId.value)
  } catch (caught) {
    toast.error('No se pudo refrescar el período', {
      description: caught instanceof Error ? caught.message : undefined,
    })
  }
}

async function recargarPlanes() {
  if (!periodo.value) return
  try {
    planes.value = await listarPlanes(periodo.value.id)
  } catch {
    planes.value = []
  }
}

async function alActualizarPlanificacion() {
  await Promise.all([recargarPeriodo(), recargarPlanes()])
}

async function confirmarPublicar() {
  if (!periodo.value) return
  publicando.value = true
  try {
    await publicarPeriodo(periodo.value.id)
    toast.success('Período publicado')
    publicarAbierto.value = false
    await recargarPeriodo()
    irAPaso('revisar')
  } catch (caught) {
    toast.error('No se pudo publicar el período', {
      description: caught instanceof Error ? caught.message : undefined,
    })
  } finally {
    publicando.value = false
  }
}

function volver() {
  void router.push({ name: 'planificacion-deberes' })
}

onMounted(cargar)
watch(periodoId, cargar)
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-col gap-4">
      <Button variant="ghost" size="sm" class="w-fit" @click="volver">
        <ArrowLeftIcon />
        Volver a planificación
      </Button>

      <div class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div v-if="periodo">
          <div class="flex flex-wrap items-center gap-2">
            <h1 class="text-2xl font-semibold tracking-tight">
              Período {{ formatDate(periodo.inicio) }} — {{ formatDate(periodo.fin) }}
            </h1>
            <Badge :variant="varianteEstadoPeriodo(periodo.estado)">
              {{ etiquetaEstadoPeriodo(periodo.estado) }}
            </Badge>
          </div>
          <p class="text-muted-foreground mt-1 text-sm">
            {{ periodo.planes }} planes · {{ periodo.ocurrencias }} ocurrencias ·
            {{ periodo.asignaciones }} asignaciones
          </p>
        </div>
        <div v-else>
          <h1 class="text-2xl font-semibold tracking-tight">Período de planificación</h1>
        </div>

        <div v-if="periodo" class="flex flex-wrap gap-2">
          <Button variant="outline" :disabled="cargando" @click="cargar">
            <RefreshCwIcon :class="{ 'animate-spin': cargando }" />
            Refrescar
          </Button>
          <Button
            v-if="periodo.estado === 'BORRADOR'"
            :disabled="!puedePublicarPeriodo(periodo)"
            @click="publicarAbierto = true"
          >
            <CheckCircle2Icon />
            Publicar período
          </Button>
        </div>
      </div>
    </div>

    <Alert v-if="error" variant="destructive">
      <AlertCircleIcon />
      <AlertTitle>No se pudo cargar el período</AlertTitle>
      <AlertDescription>
        <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <span>{{ error }}</span>
          <Button variant="outline" size="sm" @click="cargar">Reintentar</Button>
        </div>
      </AlertDescription>
    </Alert>

    <div v-if="cargando" class="text-muted-foreground flex items-center gap-2 py-10 text-sm">
      <LoaderCircleIcon class="animate-spin" />
      Cargando período…
    </div>

    <div v-else-if="periodo" class="space-y-5">
      <NavegacionPasos
        :pasos="pasos"
        :paso-activo="pasoActivo"
        aria-label="Pasos de la planificación de deberes"
        @ir-paso="irAPaso"
      />

      <template v-if="pasosVisitados.has('planificar')">
        <div v-show="pasoActivo === 'planificar'">
          <PlanificarTab
            :periodo="periodo"
            @actualizado="alActualizarPlanificacion"
            @ir-generar="irAPaso('generar')"
          />
        </div>
      </template>

      <template v-if="pasosVisitados.has('generar')">
        <div v-show="pasoActivo === 'generar'">
          <GenerarTab
            :periodo="periodo"
            :planes="planes"
            @actualizado="alActualizarPlanificacion"
            @ir-revisar="irARevisar"
          />
        </div>
      </template>

      <template v-if="pasosVisitados.has('revisar')">
        <div v-show="pasoActivo === 'revisar'">
          <RevisarTab
            :periodo="periodo"
            @actualizado="recargarPeriodo"
            @ir-seguimiento="irAPaso('seguimiento')"
          />
        </div>
      </template>

      <template v-if="pasosVisitados.has('seguimiento')">
        <div v-show="pasoActivo === 'seguimiento'">
          <SeguimientoTab :periodo="periodo" @periodo-actualizado="recargarPeriodo" />
        </div>
      </template>
    </div>

    <Dialog
      :open="publicarAbierto"
      @update:open="(valor) => { if (!valor) publicarAbierto = false }"
    >
      <DialogContent class="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Publicar período</DialogTitle>
          <DialogDescription>
            Al publicar se habilita el uso operativo del período. Debe tener al menos un plan
            y ya puede tener ocurrencias generadas.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose as-child>
            <Button variant="outline">Cancelar</Button>
          </DialogClose>
          <Button :disabled="publicando" @click="confirmarPublicar">
            <LoaderCircleIcon v-if="publicando" class="animate-spin" />
            Publicar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>
