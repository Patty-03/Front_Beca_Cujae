<script setup lang="ts">
import type { ProcesoLeer, RestriccionCrearInput, RestriccionLeer } from '@/types/alojamiento'
import type { ConjuntoLeer, ConjuntoResumen, ConjuntoVersionInput } from '@/types/reglas'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import {
  AlertCircleIcon,
  ArrowRightIcon,
  CopyIcon,
  LightbulbIcon,
  LoaderCircleIcon,
  LockIcon,
  PlusIcon,
  RefreshCwIcon,
  ShieldCheckIcon,
  SlidersHorizontalIcon,
  Trash2Icon,
} from '@lucide/vue'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import ConfirmDialog from '@/components/infraestructura/ConfirmDialog.vue'
import EditorConjuntoRegla from '@/components/reglas/EditorConjuntoRegla.vue'
import PaginacionLista from '@/components/alojamiento/PaginacionLista.vue'
import SelectorCuartosDialog from '@/components/alojamiento/SelectorCuartosDialog.vue'
import {
  agregarRestricciones,
  crearProceso,
  descartarProceso,
  quitarRestriccion,
} from '@/services/alojamiento'
import { crearVersionConjunto, listarConjuntos, obtenerConjunto } from '@/services/reglas'
import { esSoloLecturaProceso } from '@/lib/alojamiento'
import { toast } from 'vue-sonner'

const props = defineProps<{
  proceso: ProcesoLeer
  restricciones: RestriccionLeer[]
}>()
const emit = defineEmits<{
  actualizado: []
  'proceso-cambiado': [id: number]
  'ir-motor': []
}>()

const cargando = ref(false)
const error = ref('')
const conjunto = ref<ConjuntoLeer | null>(null)
const conjuntos = ref<ConjuntoResumen[]>([])

const versionDialogAbierto = ref(false)
const confirmarVersionAbierto = ref(false)
const versionando = ref(false)
const versionInput = ref<ConjuntoVersionInput | null>(null)

const restriccionForm = ref({
  conjuntoReglaId: 0,
  relajable: false,
  exclusiva: false,
  cuartoIds: [] as number[],
})
const agregandoRestriccion = ref(false)
const restriccionAQuitar = ref<RestriccionLeer | null>(null)
const quitando = ref(false)
const selectorCuartosAbierto = ref(false)

const TAMANO_PAGINA_RESTRICCIONES = 5
const paginaRestricciones = ref(1)

const restriccionesPagina = computed(() => {
  const inicio = (paginaRestricciones.value - 1) * TAMANO_PAGINA_RESTRICCIONES
  return props.restricciones.slice(inicio, inicio + TAMANO_PAGINA_RESTRICCIONES)
})

watch(
  () => props.restricciones.length,
  (total) => {
    const maxPaginas = Math.max(1, Math.ceil(total / TAMANO_PAGINA_RESTRICCIONES))
    if (paginaRestricciones.value > maxPaginas) paginaRestricciones.value = maxPaginas
  },
)

const soloLectura = computed(() => esSoloLecturaProceso(props.proceso.estado))

const estrictaObligatoria = computed({
  get: () => !restriccionForm.value.relajable,
  set: (obligatoria: boolean) => { restriccionForm.value.relajable = !obligatoria },
})

async function cargar() {
  cargando.value = true
  error.value = ''
  try {
    const [c, lista] = await Promise.all([
      obtenerConjunto(props.proceso.conjuntoReglaId),
      listarConjuntos({ ambito: 'ALOJAMIENTO', vigente: true }),
    ])
    conjunto.value = c
    conjuntos.value = lista
    if (!restriccionForm.value.conjuntoReglaId) {
      restriccionForm.value.conjuntoReglaId = props.proceso.conjuntoReglaId
    }
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : 'No se pudo cargar la configuración.'
  } finally {
    cargando.value = false
  }
}

function solicitarNuevaVersion(input: ConjuntoVersionInput) {
  versionInput.value = input
  versionDialogAbierto.value = false
  confirmarVersionAbierto.value = true
}

async function copiarRestricciones(origen: RestriccionLeer[], nuevoProcesoId: number) {
  const grupos = new Map<string, { conjuntoReglaId: number; relajable: boolean; exclusiva: boolean; cuartoIds: number[] }>()
  for (const r of origen) {
    const key = `${r.conjuntoReglaId}|${r.relajable}|${r.exclusiva}`
    const g = grupos.get(key) ?? { conjuntoReglaId: r.conjuntoReglaId, relajable: r.relajable, exclusiva: r.exclusiva, cuartoIds: [] }
    if (!g.cuartoIds.includes(r.cuartoId)) g.cuartoIds.push(r.cuartoId)
    grupos.set(key, g)
  }
  for (const g of grupos.values()) {
    await agregarRestricciones(nuevoProcesoId, {
      conjuntoReglaId: g.conjuntoReglaId,
      cuartoIds: g.cuartoIds,
      relajable: g.relajable,
      exclusiva: g.exclusiva,
    })
  }
}

async function confirmarNuevaVersion() {
  if (!versionInput.value) return
  versionando.value = true
  try {
    const nuevaVersion = await crearVersionConjunto(props.proceso.conjuntoReglaId, versionInput.value)
    const nuevoProceso = await crearProceso({
      nombre: props.proceso.nombre,
      tipo: (props.proceso.tipo as 'MASIVO' | 'INDIVIDUAL') || 'MASIVO',
      periodoRegistroId: props.proceso.periodoRegistroId,
      conjuntoReglaId: nuevaVersion.id,
      procesoOrigenId: props.proceso.id,
    })
    await copiarRestricciones(props.restricciones, nuevoProceso.id)
    if (props.proceso.estado !== 'CONFIRMADO' && props.proceso.estado !== 'DESCARTADO') {
      try { await descartarProceso(props.proceso.id) } catch { /* origen ya no crítico */ }
    }
    toast.success('Nueva versión creada', { description: `Proceso #${nuevoProceso.id}` })
    confirmarVersionAbierto.value = false
    versionInput.value = null
    emit('proceso-cambiado', nuevoProceso.id)
  } catch (caught) {
    toast.error('No se pudo crear la nueva versión', {
      description: caught instanceof Error ? caught.message : undefined,
    })
  } finally {
    versionando.value = false
  }
}

async function agregar() {
  if (!restriccionForm.value.conjuntoReglaId) {
    toast.warning('Selecciona un conjunto de reglas.')
    return
  }
  if (restriccionForm.value.cuartoIds.length === 0) {
    toast.warning('Selecciona al menos un cuarto.')
    return
  }
  agregandoRestriccion.value = true
  try {
    const input: RestriccionCrearInput = {
      conjuntoReglaId: restriccionForm.value.conjuntoReglaId,
      cuartoIds: [...restriccionForm.value.cuartoIds],
      relajable: restriccionForm.value.relajable,
      exclusiva: restriccionForm.value.exclusiva,
    }
    await agregarRestricciones(props.proceso.id, input)
    toast.success('Restricción agregada')
    restriccionForm.value.cuartoIds = []
    restriccionForm.value.relajable = false
    restriccionForm.value.exclusiva = false
    emit('actualizado')
  } catch (caught) {
    toast.error('No se pudo agregar la restricción', {
      description: caught instanceof Error ? caught.message : undefined,
    })
  } finally {
    agregandoRestriccion.value = false
  }
}

async function confirmarQuitar() {
  if (!restriccionAQuitar.value) return
  quitando.value = true
  try {
    await quitarRestriccion(props.proceso.id, restriccionAQuitar.value.id)
    toast.success('Restricción eliminada')
    restriccionAQuitar.value = null
    emit('actualizado')
  } catch (caught) {
    toast.error('No se pudo eliminar la restricción', {
      description: caught instanceof Error ? caught.message : undefined,
    })
  } finally {
    quitando.value = false
  }
}

let cargarTimer: ReturnType<typeof setTimeout> | undefined

function cargarDebounced() {
  clearTimeout(cargarTimer)
  cargarTimer = setTimeout(() => void cargar(), 300)
}

watch(() => props.proceso.id, () => {
  restriccionForm.value.conjuntoReglaId = props.proceso.conjuntoReglaId
  cargarDebounced()
}, { deep: true })
onMounted(() => {
  void cargar()
})
onUnmounted(() => clearTimeout(cargarTimer))
</script>

<template>
  <div class="space-y-4">
    <Alert v-if="error" variant="destructive">
      <AlertCircleIcon />
      <AlertTitle>No se pudo cargar la configuración</AlertTitle>
      <AlertDescription>{{ error }}</AlertDescription>
    </Alert>

    <Alert v-if="soloLectura">
      <AlertCircleIcon />
      <AlertTitle>Proceso en solo lectura</AlertTitle>
      <AlertDescription>Este proceso está {{ proceso.estado.toLowerCase() }} y no admite modificaciones.</AlertDescription>
    </Alert>

    <div class="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
      <!-- Izquierda: Reglas por edificio o cuarto -->
      <Card class="lg:col-span-7">
        <CardHeader>
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <CardTitle class="text-lg">Reglas por edificio o cuarto</CardTitle>
              <Badge variant="secondary" class="tabular-nums">{{ restricciones.length }}</Badge>
            </div>
            <Button variant="outline" size="sm" :disabled="soloLectura || cargando" @click="versionDialogAbierto = true">
              <CopyIcon />
              Nueva versión
            </Button>
          </div>
          <CardDescription>
            Define qué edificios o cuartos se reservan para cada grupo y si el motor puede flexibilizarlos cuando falten plazas.
          </CardDescription>
        </CardHeader>
        <CardContent class="space-y-3">
          <div v-if="cargando" class="text-muted-foreground flex items-center gap-2 text-sm">
            <LoaderCircleIcon class="animate-spin" />
            Cargando reglas...
          </div>

          <template v-else-if="conjunto">
            <div class="bg-muted/40 flex flex-wrap items-center gap-2 rounded border p-2 text-sm">
              <span class="font-medium">{{ conjunto.nombre }}</span>
              <Badge variant="secondary">v{{ conjunto.version }}</Badge>
              <Badge :variant="conjunto.vigente ? 'default' : 'outline'">{{ conjunto.vigente ? 'Vigente' : 'Histórico' }}</Badge>
            </div>

            <div class="flex flex-col gap-2">
              <div
                v-for="r in restriccionesPagina"
                :key="r.id"
                class="flex items-start justify-between gap-3 rounded border border-border bg-card p-3"
              >
                <div class="flex min-w-0 flex-col gap-1.5">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="font-semibold text-foreground">{{ r.cuarto }}</span>
                    <Badge :variant="r.relajable ? 'outline' : 'secondary'">
                      <SlidersHorizontalIcon v-if="r.relajable" class="size-3" />
                      <LockIcon v-else class="size-3" />
                      {{ r.relajable ? 'Flexible (relajable)' : 'Obligatoria' }}
                    </Badge>
                    <Badge v-if="r.exclusiva" class="border-blue-200 bg-blue-50 text-blue-800">
                      <ShieldCheckIcon class="size-3" />
                      Uso exclusivo
                    </Badge>
                  </div>
                  <p class="text-xs text-muted-foreground">
                    Grupo: <strong class="font-medium text-foreground">{{ r.conjunto }} (v{{ r.conjuntoVersion }})</strong>
                    · {{ r.relajable ? 'Se intenta cumplir; si faltan plazas, el motor puede reubicarlos.' : 'El motor nunca romperá esta regla.' }}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  :disabled="soloLectura"
                  title="Quitar regla"
                  @click="restriccionAQuitar = r"
                >
                  <Trash2Icon />
                </Button>
              </div>

              <div v-if="restricciones.length === 0" class="text-muted-foreground py-6 text-center text-sm">
                Sin reglas de ubicación configuradas.
              </div>

              <PaginacionLista
                v-model:pagina="paginaRestricciones"
                :total="restricciones.length"
                :tamano="TAMANO_PAGINA_RESTRICCIONES"
              />
            </div>

            <div class="flex items-start gap-2 rounded border border-border bg-muted p-3" v-once>
              <LightbulbIcon class="mt-0.5 size-4 shrink-0 text-primary" />
              <p class="text-xs text-muted-foreground">
                <strong class="font-semibold text-foreground">Consejo:</strong> Usa
                <strong class="font-medium text-foreground">Flexible (relajable)</strong> para preferencias de cercanía o facultad.
                Si marque demasiadas reglas como <strong class="font-medium text-foreground">Obligatorias</strong>, más estudiantes podrían quedar sin cuarto.
              </p>
            </div>

            <p class="text-xs text-muted-foreground">
              Al crear una nueva versión se genera un proceso derivado con las reglas actualizadas, se copian las restricciones y se descarta el proceso actual.
            </p>
          </template>
        </CardContent>
      </Card>

      <!-- Derecha: Agregar regla de ubicación -->
      <Card v-if="!soloLectura" class="lg:col-span-5">
        <CardHeader>
          <CardTitle class="text-lg">Agregar regla de ubicación</CardTitle>
          <CardDescription>Asigna un grupo de estudiantes a un edificio o cuarto específico.</CardDescription>
        </CardHeader>
        <CardContent class="space-y-4">
          <div class="space-y-1.5">
            <Label>1. ¿Qué cuartos quieres configurar?</Label>
            <div class="flex items-center justify-between gap-3 rounded border border-border bg-card p-3">
              <span class="min-w-0 text-sm">
                <template v-if="restriccionForm.cuartoIds.length">
                  <span class="font-semibold text-foreground">{{ restriccionForm.cuartoIds.length }}</span>
                  <span class="text-muted-foreground"> cuarto(s) seleccionado(s)</span>
                </template>
                <span v-else class="text-muted-foreground">Sin cuartos seleccionados</span>
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                :disabled="soloLectura"
                class="shrink-0"
                @click="selectorCuartosAbierto = true"
              >
                <PlusIcon />
                Seleccionar cuartos
              </Button>
            </div>
          </div>

          <div class="space-y-1.5">
            <Label>2. ¿Para qué grupo de estudiantes?</Label>
            <Select v-model="restriccionForm.conjuntoReglaId">
              <SelectTrigger class="w-full"><SelectValue placeholder="Seleccionar conjunto" /></SelectTrigger>
              <SelectContent>
                <SelectItem v-for="c in conjuntos" :key="c.id" :value="c.id">{{ c.nombre }} (v{{ c.version }})</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <fieldset class="space-y-2">
            <legend class="text-sm font-semibold text-foreground mb-1">3. ¿Qué tan estricta es esta regla?</legend>
            <label
              class="flex cursor-pointer items-start gap-2 rounded border p-3"
              :class="estrictaObligatoria ? 'border-primary bg-secondary/40' : 'border-border bg-card hover:bg-muted'"
            >
              <input v-model="estrictaObligatoria" type="radio" :value="true" class="mt-0.5 size-4 accent-primary" />
              <span class="flex flex-col gap-0.5">
                <span class="text-sm font-semibold text-foreground">Obligatoria (siempre se cumple)</span>
                <span class="text-xs text-muted-foreground">El algoritmo nunca asignará fuera de esta regla, aunque falten plazas.</span>
              </span>
            </label>
            <label
              class="flex cursor-pointer items-start gap-2 rounded border p-3"
              :class="!estrictaObligatoria ? 'border-primary bg-secondary/40' : 'border-border bg-card hover:bg-muted'"
            >
              <input v-model="estrictaObligatoria" type="radio" :value="false" class="mt-0.5 size-4 accent-primary" />
              <span class="flex flex-col gap-0.5">
                <span class="text-sm font-semibold text-foreground">Flexible (relajable)</span>
                <span class="text-xs text-muted-foreground">Es una preferencia: si no alcanza el espacio, el motor puede ceder para ubicar a más estudiantes.</span>
              </span>
            </label>
          </fieldset>

          <label class="flex cursor-pointer items-start gap-2 rounded border border-border bg-muted p-3">
            <input v-model="restriccionForm.exclusiva" type="checkbox" class="mt-0.5 size-4 rounded border-input accent-primary" />
            <span class="flex flex-col gap-0.5">
              <span class="text-sm font-semibold text-foreground">Uso exclusivo de estos cuartos</span>
              <span class="text-xs text-muted-foreground">Si sobran camas, no podrán ocuparse con estudiantes de otros grupos.</span>
            </span>
          </label>

          <div class="flex justify-end border-t border-border pt-3">
            <Button :disabled="agregandoRestriccion" @click="agregar" class="w-full">
              <LoaderCircleIcon v-if="agregandoRestriccion" class="animate-spin" />
              <PlusIcon v-else />
              Agregar regla de ubicación
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>

    <div class="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card p-4">
      <span class="text-sm text-muted-foreground">
        Cuando tus reglas estén listas, pasa al motor para calcular las asignaciones.
      </span>
      <Button @click="emit('ir-motor')">
        Continuar a Motor y ejecución
        <ArrowRightIcon />
      </Button>
    </div>

    <Dialog v-model:open="versionDialogAbierto">
      <DialogContent class="max-h-[90vh] overflow-y-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Nueva versión de reglas base</DialogTitle>
          <DialogDescription>
            Ajusta condiciones y prioridades. Al confirmar se creará un proceso derivado con la nueva versión,
            se copiarán las restricciones y se descartará el proceso actual.
          </DialogDescription>
        </DialogHeader>
        <EditorConjuntoRegla
          v-if="conjunto"
          ambito="ALOJAMIENTO"
          :modelo="conjunto"
          @guardar="(v) => solicitarNuevaVersion(v as ConjuntoVersionInput)"
          @cancelar="versionDialogAbierto = false"
        />
      </DialogContent>
    </Dialog>

    <ConfirmDialog
      :open="confirmarVersionAbierto"
      titulo="Crear nueva versión del proceso"
      descripcion="Se creará un nuevo proceso con la versión actualizada de reglas, se copiarán las restricciones actuales y se descartará este proceso. Serás redirigido al nuevo proceso."
      confirm-label="Crear versión"
      :cargando="versionando"
      @update:open="(v) => { if (!v) { confirmarVersionAbierto = false; versionInput = null } }"
      @confirmar="confirmarNuevaVersion"
    />

    <ConfirmDialog
      :open="restriccionAQuitar !== null"
      titulo="Quitar regla de ubicación"
      :descripcion="`Se eliminará la regla sobre el cuarto ${restriccionAQuitar?.cuarto ?? ''}.`"
      confirm-label="Quitar"
      :cargando="quitando"
      @update:open="(v) => { if (!v) restriccionAQuitar = null }"
      @confirmar="confirmarQuitar"
    />

    <SelectorCuartosDialog
      v-model:open="selectorCuartosAbierto"
      v-model:modeloValue="restriccionForm.cuartoIds"
    />
  </div>
</template>
