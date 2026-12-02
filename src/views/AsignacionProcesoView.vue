<script setup lang="ts">
import type { NoAlojado, PeriodoRegistro, PreasignacionLeer, ProcesoLeer, RestriccionLeer } from '@/types/alojamiento'
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  CheckCircle2Icon,
  CheckIcon,
  ClockIcon,
  LoaderCircleIcon,
  PlayIcon,
  SettingsIcon,
  ShieldCheckIcon,
  Trash2Icon,
  UserCheckIcon,
  XIcon,
} from '@lucide/vue'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import ConfirmDialog from '@/components/infraestructura/ConfirmDialog.vue'
import StepperProceso from '@/components/alojamiento/StepperProceso.vue'
import PasoCrearProceso from '@/components/alojamiento/PasoCrearProceso.vue'
import PasoRestricciones from '@/components/alojamiento/PasoRestricciones.vue'
import PasoCandidatos from '@/components/alojamiento/PasoCandidatos.vue'
import PasoPrioridad from '@/components/alojamiento/PasoPrioridad.vue'
import PasoCuartosPermitidos from '@/components/alojamiento/PasoCuartosPermitidos.vue'
import PasoResolver from '@/components/alojamiento/PasoResolver.vue'
import PasoGuardarPropuesta from '@/components/alojamiento/PasoGuardarPropuesta.vue'
import RevisarProcesoTab from '@/components/alojamiento/RevisarProcesoTab.vue'
import ConfirmarProcesoTab from '@/components/alojamiento/ConfirmarProcesoTab.vue'
import {
  descartarProceso,
  listarNoAlojados,
  listarPeriodosRegistro,
  listarPreasignaciones,
  listarRestricciones,
  obtenerProceso,
} from '@/services/alojamiento'
import { formatDate, formatNumber } from '@/lib/format'
import {
  etiquetaEstadoProceso,
  etiquetaPeriodoRegistro,
  etiquetaTipoProceso,
  puedeDescartarProceso,
  varianteEstadoProceso,
} from '@/lib/alojamiento'
import { toast } from 'vue-sonner'

const route = useRoute()
const router = useRouter()

const proceso = ref<ProcesoLeer | null>(null)
const periodos = ref<PeriodoRegistro[]>([])
const restricciones = ref<RestriccionLeer[]>([])
const preasignaciones = ref<PreasignacionLeer[]>([])
const noAlojados = ref<NoAlojado[]>([])
const cargando = ref(true)
const error = ref('')
const pasoActivo = ref(1)
const resultadoEjecucion = ref<any | null>(null)
const descartarAbierto = ref(false)
const descartando = ref(false)

const procesoId = computed(() => Number(route.params.procesoId))

type PasoInfo = {
  id: number
  label: string
  icon: any
  descripcion: string
  completado: boolean
  activo: boolean
  bloqueado: boolean
}

const iconosPasos: Record<number, any> = {
  1: SettingsIcon,
  2: ShieldCheckIcon,
  3: UserCheckIcon,
  4: PlayIcon,
  5: ClockIcon,
  6: ArrowLeftIcon,
  7: CheckIcon,
  8: XIcon,
  9: UserCheckIcon,
}

const etiquetasPasos: Record<number, { label: string; descripcion: string }> = {
  1: { label: 'Crear proceso', descripcion: 'Nombre, tipo, período y conjunto de reglas' },
  2: { label: 'Restricciones', descripcion: 'Reglas y restricciones por cuarto' },
  3: { label: 'Candidatos', descripcion: 'Estudiantes elegibles para alojamiento' },
  4: { label: 'Prioridad', descripcion: 'Orden de asignación por prioridad' },
  5: { label: 'Cuartos', descripcion: 'Cuartos permitidos para asignación' },
  6: { label: 'Resolver', descripcion: 'Ejecutar motor de asignación' },
  7: { label: 'Guardar', descripcion: 'Guardar propuesta (EN_REVISIÓN)' },
  8: { label: 'Revisar', descripcion: 'Revisar y ajustar propuesta' },
  9: { label: 'Confirmar', descripcion: 'Confirmar proceso final' },
}

const pasos = ref<PasoInfo[]>([
  { id: 1, label: 'Crear proceso', icon: SettingsIcon, descripcion: '', completado: false, activo: false, bloqueado: false },
  { id: 2, label: 'Restricciones', icon: ShieldCheckIcon, descripcion: '', completado: false, activo: false, bloqueado: true },
  { id: 3, label: 'Candidatos', icon: UserCheckIcon, descripcion: '', completado: false, activo: false, bloqueado: true },
  { id: 4, label: 'Prioridad', icon: PlayIcon, descripcion: '', completado: false, activo: false, bloqueado: true },
  { id: 5, label: 'Cuartos', icon: ClockIcon, descripcion: '', completado: false, activo: false, bloqueado: true },
  { id: 6, label: 'Resolver', icon: ArrowLeftIcon, descripcion: '', completado: false, activo: false, bloqueado: true },
  { id: 7, label: 'Guardar', icon: CheckIcon, descripcion: '', completado: false, activo: false, bloqueado: true },
  { id: 8, label: 'Revisar', icon: XIcon, descripcion: '', completado: false, activo: false, bloqueado: true },
  { id: 9, label: 'Confirmar', icon: UserCheckIcon, descripcion: '', completado: false, activo: false, bloqueado: true },
])

async function cargarAuxiliares() {
  if (!proceso.value) return
  const [r, p, n] = await Promise.all([
    listarRestricciones(proceso.value.id).catch(() => [] as RestriccionLeer[]),
    listarPreasignaciones(proceso.value.id).catch(() => [] as PreasignacionLeer[]),
    listarNoAlojados(proceso.value.id).catch(() => [] as NoAlojado[]),
  ])
  restricciones.value = r
  preasignaciones.value = p
  noAlojados.value = n
}

async function cargar() {
  const id = procesoId.value
  if (!Number.isFinite(id) || id <= 0) {
    error.value = 'El proceso solicitado no es válido.'
    cargando.value = false
    return
  }
  cargando.value = true
  error.value = ''
  try {
    const [pr, pers] = await Promise.all([obtenerProceso(id), listarPeriodosRegistro()])
    proceso.value = pr
    periodos.value = pers
    await cargarAuxiliares()

    if (pr.estado === 'BORRADOR') {
      pasoActivo.value = 1
    } else if (pr.estado === 'EN_REVISION') {
      pasoActivo.value = 8
    } else if (pr.estado === 'CONFIRMADO') {
      pasoActivo.value = 9
    }

    if (pr.estado !== 'BORRADOR') {
      for (let i = 1; i <= 5; i++) {
        const p = pasos.value.find((x) => x.id === i)
        if (p) p.completado = true
      }
    }
    if (pr.estado === 'EN_REVISION' || pr.estado === 'CONFIRMADO') {
      const p6 = pasos.value.find((x) => x.id === 6)
      if (p6) p6.completado = true
      const p7 = pasos.value.find((x) => x.id === 7)
      if (p7) p7.completado = true
    }
    if (pr.estado === 'CONFIRMADO') {
      const p8 = pasos.value.find((x) => x.id === 8)
      if (p8) p8.completado = true
      const p9 = pasos.value.find((x) => x.id === 9)
      if (p9) p9.completado = true
    }
  } catch (caught) {
    proceso.value = null
    error.value = caught instanceof Error ? caught.message : 'No se pudo cargar el proceso.'
  } finally {
    cargando.value = false
  }
}

async function recargarProceso() {
  if (!proceso.value) return
  try {
    proceso.value = await obtenerProceso(proceso.value.id)
  } catch {
    /* mantener estado actual */
  }
}

async function recargarTodo() {
  await recargarProceso()
  await cargarAuxiliares()
}

function volver() {
  void router.push('/asignacion-cuartos')
}

async function confirmarDescartar() {
  if (!proceso.value) return
  descartando.value = true
  try {
    await descartarProceso(proceso.value.id)
    toast.success('Proceso descartado')
    descartarAbierto.value = false
    await recargarTodo()
    void router.push('/asignacion-cuartos')
  } catch (caught) {
    toast.error('No se pudo descartar el proceso', {
      description: caught instanceof Error ? caught.message : undefined,
    })
  } finally {
    descartando.value = false
  }
}

function irAProceso(id: number) {
  void router.replace(`/asignacion-cuartos/${id}`)
}

function irAPaso(id: any) {
  const p = pasos.value.find((x) => x.id === id)
  if (p && !p.bloqueado) {
    pasoActivo.value = id
  }
}

function handlePasoClick(id: number) {
  irAPaso(id)
}

function siguientePaso() {
  const p = pasos.value.find((x) => x.id === pasoActivo.value)
  if (p && p.completado && pasoActivo.value < pasos.value.length) {
    pasoActivo.value = pasoActivo.value + 1
  }
}

function anteriorPaso() {
  if (pasoActivo.value > 1) {
    pasoActivo.value = pasoActivo.value - 1
  }
}

function onPasoCreado(id: number) {
  const p1 = pasos.value.find((x) => x.id === 1)
  if (p1) p1.completado = true
  pasoActivo.value = 2
  const p2 = pasos.value.find((x) => x.id === 2)
  if (p2) p2.bloqueado = false
}

function onPasoRestriccionesCompletado() {
  const p2 = pasos.value.find((x) => x.id === 2)
  if (p2) p2.completado = true
  const p3 = pasos.value.find((x) => x.id === 3)
  if (p3) p3.bloqueado = false
  pasoActivo.value = 3
}

function onPasoCandidatosCompletado() {
  const p3 = pasos.value.find((x) => x.id === 3)
  if (p3) p3.completado = true
  const p4 = pasos.value.find((x) => x.id === 4)
  if (p4) p4.bloqueado = false
  pasoActivo.value = 4
}

function onPasoPrioridadCompletado() {
  const p4 = pasos.value.find((x) => x.id === 4)
  if (p4) p4.completado = true
  const p5 = pasos.value.find((x) => x.id === 5)
  if (p5) p5.bloqueado = false
  pasoActivo.value = 5
}

function onPasoCuartosCompletado() {
  const p5 = pasos.value.find((x) => x.id === 5)
  if (p5) p5.completado = true
  const p6 = pasos.value.find((x) => x.id === 6)
  if (p6) p6.bloqueado = false
  pasoActivo.value = 6
}

function onPasoResolverEjecutado() {
  const p6 = pasos.value.find((x) => x.id === 6)
  if (p6) p6.completado = true
  const p7 = pasos.value.find((x) => x.id === 7)
  if (p7) p7.bloqueado = false
  pasoActivo.value = 7
}

function onPasoGuardarListoParaRevisar() {
  const p7 = pasos.value.find((x) => x.id === 7)
  if (p7) p7.completado = true
  const p8 = pasos.value.find((x) => x.id === 8)
  if (p8) p8.bloqueado = false
  pasoActivo.value = 8
}

function irARetirar() {
  pasoActivo.value = 8
}

onMounted(cargar)
watch(procesoId, cargar)
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-col gap-4">
      <Button variant="ghost" size="sm" class="w-fit" @click="volver">
        <ArrowLeftIcon />
        Volver a asignación de cuartos
      </Button>

      <div class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div v-if="proceso">
          <div class="flex flex-wrap items-center gap-2">
            <h1 class="text-2xl font-semibold tracking-tight">{{ proceso.nombre }}</h1>
            <Badge :variant="varianteEstadoProceso(proceso.estado)">
              {{ etiquetaEstadoProceso(proceso.estado) }}
            </Badge>
          </div>
          <p class="text-muted-foreground mt-1 text-sm">
            #{{ proceso.id }} · {{ etiquetaTipoProceso(proceso.tipo) }} · {{ etiquetaPeriodoRegistro(periodos, proceso.periodoRegistroId) }} · {{ proceso.curso }}
          </p>
          <p class="text-muted-foreground text-xs">
            Conjunto: {{ proceso.conjunto || '—' }} (v{{ proceso.conjuntoVersion }}) ·
            {{ formatNumber(proceso.restricciones) }} restricciones ·
            {{ formatNumber(proceso.preasignaciones) }} preasignaciones
            <span v-if="proceso.creadoEn"> · Creado {{ formatDate(proceso.creadoEn) }}</span>
          </p>
        </div>
        <div v-else>
          <h1 class="text-2xl font-semibold tracking-tight">Proceso de asignación</h1>
        </div>

        <div v-if="proceso" class="flex flex-wrap gap-2">
          <Button variant="outline" :disabled="cargando" @click="cargar">
            <LoaderCircleIcon :class="{ 'animate-spin': cargando }" />
            Refrescar
          </Button>
          <Button
            v-if="puedeDescartarProceso(proceso.estado)"
            variant="outline"
            @click="descartarAbierto = true"
          >
            <Trash2Icon />
            Descartar
          </Button>
        </div>
      </div>
    </div>

    <Alert v-if="error" variant="destructive">
      <AlertCircleIcon />
      <AlertTitle>No se pudo cargar el proceso</AlertTitle>
      <AlertDescription>
        <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <span>{{ error }}</span>
          <Button variant="outline" size="sm" @click="cargar">Reintentar</Button>
        </div>
      </AlertDescription>
    </Alert>

    <div v-if="cargando" class="text-muted-foreground flex items-center gap-2 py-10 text-sm">
      <LoaderCircleIcon class="animate-spin" />
      Cargando proceso...
    </div>

      <StepperProceso
        v-else-if="proceso"
        :pasos="pasos"
        :paso-activo="pasoActivo"
        @paso-click="irAPaso"
      />

    <div class="space-y-4">
      <PasoCrearProceso
        v-if="pasoActivo === 1"
        :proceso="proceso"
        @completado="onPasoCreado"
        @proceso-cambiado="(id: number) => irAPaso(id as any)"
        @error="error = $event"
      />

      <PasoRestricciones
        v-else-if="pasoActivo === 2"
        :proceso="proceso"
        :restricciones="restricciones"
        @completado="onPasoRestriccionesCompletado"
        @actualizado="recargarTodo"
      />

      <PasoCandidatos
        v-else-if="pasoActivo === 3"
        :proceso="proceso"
        @completado="onPasoCandidatosCompletado"
      />

      <PasoPrioridad
        v-else-if="pasoActivo === 4"
        :proceso="proceso"
        @completado="onPasoPrioridadCompletado"
      />

      <PasoCuartosPermitidos
        v-else-if="pasoActivo === 5"
        :proceso="proceso"
        @completado="onPasoCuartosCompletado"
      />

      <PasoResolver
        v-else-if="pasoActivo === 6"
        :proceso="proceso"
        :resultado-ejecucion="resultadoEjecucion"
        @completado="onPasoResolverEjecutado"
        @ejecutado="resultadoEjecucion = $event"
      />

      <PasoGuardarPropuesta
        v-else-if="pasoActivo === 7"
        :proceso="proceso"
        :resultado-ejecucion="resultadoEjecucion"
        @completado="onPasoGuardarListoParaRevisar"
        @listo-para-revisar="irARetirar()"
      />

      <RevisarProcesoTab
        v-else-if="pasoActivo === 8"
        :proceso="proceso!"
        :preasignaciones="preasignaciones"
        :no-alojados="noAlojados"
        @actualizado="recargarTodo"
      />

      <ConfirmarProcesoTab
        v-else-if="pasoActivo === 9"
        :proceso="proceso!"
        :preasignaciones="preasignaciones"
        :no-alojados="noAlojados"
        @actualizado="recargarTodo"
        @confirmado="recargarTodo"
        @descartado="volver"
      />
    </div>

    <ConfirmDialog
      :open="descartarAbierto"
      titulo="Descartar proceso"
      :descripcion="`¿Descartar el proceso &quot;${proceso?.nombre ?? ''}&quot; (#${proceso?.id ?? ''})? Esta acción no se puede deshacer.`"
      confirm-label="Descartar"
      :cargando="descartando"
      @update:open="(v) => { if (!v) descartarAbierto = false }"
      @confirmar="confirmarDescartar"
    />
  </div>
</template>