<script setup lang="ts">
import type { PeriodoRegistro, ProcesoLeer } from '@/types/alojamiento'
import { computed, ref, watch } from 'vue'
import {
  AlertCircleIcon,
  LoaderCircleIcon,
  PlusIcon,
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
import { Input } from '@/components/ui/input'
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
import {
  crearProceso,
  listarPeriodosRegistro,
} from '@/services/alojamiento'
import { crearConjunto, listarConjuntos } from '@/services/reglas'
import { toast } from 'vue-sonner'

const props = defineProps<{
  proceso: ProcesoLeer | null
}>()
const emit = defineEmits(['proceso-cambiado', 'completado', 'error'])

const cargando = ref(false)
const error = ref('')
const periodos = ref<PeriodoRegistro[]>([])
const conjuntos = ref<any[]>([])

const nombre = ref('')
const tipo = ref<'MASIVO' | 'INDIVIDUAL'>('MASIVO')
const periodoRegistroId = ref<number | null>(null)
const conjuntoReglaId = ref<number | null>(null)
const dialogoNuevoConjunto = ref(false)

const esValido = computed(() => {
  return Boolean(
    nombre.value.trim() &&
      tipo.value &&
      periodoRegistroId.value &&
      conjuntoReglaId.value
  )
})

async function cargar() {
  cargando.value = true
  error.value = ''
  try {
    const [pers, lista] = await Promise.all([
      listarPeriodosRegistro(),
      listarConjuntos({ ambito: 'ALOJAMIENTO', vigente: true }),
    ])
    periodos.value = pers
    conjuntos.value = lista
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : 'No se pudo cargar la configuración.'
  } finally {
    cargando.value = false
  }
}

async function crear() {
  if (!esValido.value) {
    error.value = 'Por favor completa todos los campos obligatorios.'
    return
  }

  cargando.value = true
  error.value = ''
  try {
    const creado = await crearProceso({
      nombre: nombre.value.trim(),
      tipo: tipo.value,
      periodoRegistroId: periodoRegistroId.value!,
      conjuntoReglaId: conjuntoReglaId.value!,
      procesoOrigenId: props.proceso?.id || null,
    })
    emit('proceso-cambiado', creado.id)
    emit('completado')
    toast.success('Proceso creado', { description: `Proceso #${creado.id}` })
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : 'No se pudo crear el proceso.'
    emit('error', error.value)
  } finally {
    cargando.value = false
  }
}

function abrirNuevoConjunto() {
  dialogoNuevoConjunto.value = true
}

watch(() => props.proceso, () => {
  if (props.proceso) {
    nombre.value = props.proceso.nombre
    tipo.value = props.proceso.tipo as 'MASIVO' | 'INDIVIDUAL'
    periodoRegistroId.value = props.proceso.periodoRegistroId
    conjuntoReglaId.value = props.proceso.conjuntoReglaId
  }
})

onMounted(cargar)
</script>

<template>
  <div class="space-y-4">
    <Alert v-if="error" variant="destructive">
      <AlertCircleIcon />
      <AlertTitle>Error al crear proceso</AlertTitle>
      <AlertDescription>{{ error }}</AlertDescription>
    </Alert>

    <Card>
      <CardHeader>
        <CardTitle>1. Crear proceso</CardTitle>
        <CardDescription>
          Define los datos básicos del proceso de asignación de cuartos.
        </CardDescription>
      </CardHeader>
      <CardContent class="space-y-4">
        <div class="grid gap-4 sm:grid-cols-2">
          <div class="space-y-1.5">
            <Label for="nombre-proceso">Nombre del proceso</Label>
            <Input
              id="nombre-proceso"
              v-model="nombre"
              placeholder="Ej: Asignación 2026-1 Semestre 1"
              required
              class="w-full"
            />
          </div>
          <div class="space-y-1.5 sm:col-span-2">
            <Label for="tipo-proceso">Tipo de proceso</Label>
            <Select v-model="tipo" id="tipo-proceso">
              <SelectTrigger class="w-full"><SelectValue placeholder="Seleccionar tipo" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="MASIVO">Masivo (asignación automática)</SelectItem>
                <SelectItem value="INDIVIDUAL">Individual (asignación manual)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div class="grid gap-4 sm:grid-cols-2">
          <div class="space-y-1.5">
            <Label for="periodo-proceso">Período de registro</Label>
            <Select v-model="periodoRegistroId" id="periodo-proceso">
              <SelectTrigger class="w-full"><SelectValue placeholder="Seleccionar período" /></SelectTrigger>
              <SelectContent>
                <SelectItem v-for="p in periodos" :key="p.id" :value="p.id">
                  {{ p.inicio }} al {{ p.fin }}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div class="space-y-1.5">
            <Label for="conjunto-proceso">Conjunto de reglas</Label>
            <div class="flex gap-2">
              <Select v-model="conjuntoReglaId" id="conjunto-proceso" class="flex-1">
                <SelectTrigger class="w-full"><SelectValue placeholder="Seleccionar conjunto" /></SelectTrigger>
                <SelectContent>
                  <SelectItem v-for="c in conjuntos" :key="c.id" :value="c.id">
                    {{ c.nombre }} (v{{ c.version }})
                  </SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" size="icon" @click="abrirNuevoConjunto">
                <PlusIcon />
              </Button>
            </div>
          </div>
        </div>

        <div class="flex justify-end pt-2">
          <Button
            :disabled="!esValido || cargando"
            @click="crear"
            class="w-full sm:w-auto"
          >
            <LoaderCircleIcon v-if="cargando" class="animate-spin" />
            <span>{{ cargando ? 'Creando…' : 'Crear proceso' }}</span>
          </Button>
        </div>
      </CardContent>
    </Card>

    <Dialog v-model:open="dialogoNuevoConjunto">
      <DialogContent class="max-h-[90vh] overflow-y-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Nuevo conjunto de reglas</DialogTitle>
          <DialogDescription>
            Define las condiciones y prioridades para este proceso de asignación.
          </DialogDescription>
        </DialogHeader>
        <!-- El editor de conjunto se integraría aquí -->
        <div class="p-4 text-muted-foreground text-sm">
          Usa el botón "Conjunto de reglas" para crear un nuevo conjunto desde el módulo de reglas.
        </div>
      </DialogContent>
    </Dialog>
  </div>
</template>