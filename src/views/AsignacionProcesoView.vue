<script setup lang="ts">
import type { NoAlojado, PeriodoRegistro, PreasignacionLeer, ProcesoLeer, RestriccionLeer } from '@/types/alojamiento'
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  ClipboardListIcon,
  LoaderCircleIcon,
  PlayIcon,
  PlusIcon,
  RefreshCwIcon,
  SettingsIcon,
  ShieldCheckIcon,
  Trash2Icon,
} from '@lucide/vue'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import ConfirmDialog from '@/components/infraestructura/ConfirmDialog.vue'
import NavegacionPasos, { type PasoNavegacion } from '@/components/alojamiento/NavegacionPasos.vue'
import PeriodoRegistroDialog from '@/components/alojamiento/PeriodoRegistroDialog.vue'
import ConfigurarProcesoTab from '@/components/alojamiento/ConfigurarProcesoTab.vue'
import EjecutarProcesoTab from '@/components/alojamiento/EjecutarProcesoTab.vue'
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
const pasoActivo = ref('configurar')
const descartarAbierto = ref(false)
const descartando = ref(false)
const periodoDialogAbierto = ref(false)

const pasosVisitados = reactive(new Set<string>())
watch(pasoActivo, (id) => { pasosVisitados.add(id) }, { flush: 'sync' })

const procesoId = computed(() => Number(route.params.procesoId))

const pasos = computed<PasoNavegacion[]>(() => {
  const estado = proceso.value?.estado ?? 'BORRADOR'
  const confirmado = estado === 'CONFIRMADO'
  const enRevision = estado === 'EN_REVISION' || confirmado
  return [
    {
      id: 'configurar',
      titulo: 'Reglas y ubicación',
      subtitulo: 'Obligatorias y flexibles',
      icono: SettingsIcon,
      completado: enRevision,
    },
    {
      id: 'ejecutar',
      titulo: 'Motor y ejecución',
      subtitulo: 'Algoritmo de asignación',
      icono: PlayIcon,
      completado: enRevision,
    },
    {
      id: 'revisar',
      titulo: 'Revisar resultados',
      subtitulo: 'Cuartos y pendientes',
      icono: ClipboardListIcon,
      completado: confirmado,
      deshabilitado: !enRevision,
    },
    {
      id: 'confirmar',
      titulo: 'Confirmar reservas',
      subtitulo: 'Guardar definitivas',
      icono: ShieldCheckIcon,
      completado: confirmado,
      deshabilitado: !enRevision,
    },
  ]
})

function irAPaso(id: string) {
  pasoActivo.value = id
}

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
      pasoActivo.value = 'configurar'
    } else if (pr.estado === 'EN_REVISION') {
      pasoActivo.value = 'revisar'
    } else if (pr.estado === 'CONFIRMADO') {
      pasoActivo.value = 'confirmar'
    }
    pasosVisitados.add(pasoActivo.value)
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

async function recargarPeriodos() {
  try {
    periodos.value = await listarPeriodosRegistro()
  } catch {
    /* mantener la lista actual */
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

onMounted(cargar)

let cargarProcesoTimer: ReturnType<typeof setTimeout> | undefined

function cargarProcesoDebounced() {
  clearTimeout(cargarProcesoTimer)
  cargarProcesoTimer = setTimeout(() => void cargar(), 300)
}

watch(procesoId, cargarProcesoDebounced)
onUnmounted(() => clearTimeout(cargarProcesoTimer))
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
          <Button variant="outline" @click="periodoDialogAbierto = true">
            <PlusIcon />
            Agregar período
          </Button>
          <Button variant="outline" :disabled="cargando" @click="cargar">
            <RefreshCwIcon :class="{ 'animate-spin': cargando }" />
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

    <div v-else-if="proceso" class="space-y-4">
      <NavegacionPasos
        :pasos="pasos"
        :paso-activo="pasoActivo"
        @ir-paso="irAPaso"
      />

      <template v-if="pasosVisitados.has('configurar')">
        <Card v-show="pasoActivo === 'configurar'">
          <CardHeader class="pb-3">
            <CardTitle>1. Reglas y ubicación</CardTitle>
            <CardDescription>
              Define qué cuartos se reservan para cada grupo de estudiantes y si las reglas son obligatorias o flexibles.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ConfigurarProcesoTab
              :proceso="proceso"
              :restricciones="restricciones"
              @actualizado="recargarTodo"
              @proceso-cambiado="irAProceso"
              @ir-motor="irAPaso('ejecutar')"
            />
          </CardContent>
        </Card>
      </template>

      <template v-if="pasosVisitados.has('ejecutar')">
        <Card v-show="pasoActivo === 'ejecutar'">
          <CardHeader class="pb-3">
            <CardTitle>2. Motor y ejecución</CardTitle>
            <CardDescription>
              Ejecuta el motor para calcular las preasignaciones del proceso.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <EjecutarProcesoTab
              :proceso="proceso"
              :restricciones="restricciones"
              @actualizado="recargarTodo"
              @ir-revisar="irAPaso('revisar')"
            />
          </CardContent>
        </Card>
      </template>

      <template v-if="pasosVisitados.has('revisar')">
        <Card v-show="pasoActivo === 'revisar'">
          <CardHeader class="pb-3">
            <CardTitle>3. Revisar resultados</CardTitle>
            <CardDescription>
              Revisa las preasignaciones, ajusta cuartos y asigna manualmente a los estudiantes pendientes.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <RevisarProcesoTab
              :proceso="proceso"
              :preasignaciones="preasignaciones"
              :no-alojados="noAlojados"
              @actualizado="recargarTodo"
            />
          </CardContent>
        </Card>
      </template>

      <template v-if="pasosVisitados.has('confirmar')">
        <Card v-show="pasoActivo === 'confirmar'">
          <CardHeader class="pb-3">
            <CardTitle>4. Confirmar reservas</CardTitle>
            <CardDescription>
              Confirma las preasignaciones como reservas definitivas del proceso.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ConfirmarProcesoTab
              :proceso="proceso"
              :preasignaciones="preasignaciones"
              :no-alojados="noAlojados"
              @actualizado="recargarTodo"
              @confirmado="recargarTodo"
              @descartado="volver"
            />
          </CardContent>
        </Card>
      </template>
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

    <PeriodoRegistroDialog v-model:open="periodoDialogAbierto" @guardado="recargarPeriodos" />
  </div>
</template>
