<script setup lang="ts">
import type { ProcesoLeer } from '@/types/alojamiento'
import { computed, ref, watch } from 'vue'
import { LoaderCircleIcon, PlayIcon } from '@lucide/vue'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { ejecutarProceso } from '@/services/alojamiento'
import { toast } from 'vue-sonner'

const props = defineProps<{
  proceso: ProcesoLeer | null
}>()
const emit = defineEmits<{
  completado: []
  ejecutado: []
}>()

const cargando = ref(false)
const error = ref('')
const resultado = ref<any | null>(null)

const algoritmo = ref<'VORAZ' | 'VORAZ_REPARADO' | 'CPSAT' | 'CPSAT_VORAZ'>('CPSAT_VORAZ')
const base = ref<'FIJANDO_BLOQUEADAS' | 'DESDE_CERO'>('FIJANDO_BLOQUEADAS')
const tiempoMaximo = ref(1)
const estudianteIds: number[] = []
const relajarRestricciones: number[] = []

const puedeEjecutar = computed(() => Boolean(props.proceso))

async function ejecutar() {
  if (!props.proceso || cargando.value) return

  cargando.value = true
  error.value = ''
  resultado.value = null

  try {
    const res = await ejecutarProceso(props.proceso.id, {
      base: base.value,
      estudianteIds: estudianteIds.length ? [...estudianteIds] : undefined,
      relajarRestricciones: relajarRestricciones.length ? [...relajarRestricciones] : undefined,
      tiempoMaximo: tiempoMaximo.value,
      algoritmo: algoritmo.value,
    })
    resultado.value = res
    emit('ejecutado')
    emit('completado')
    toast.success('Asignación ejecutada', {
      description: `${res.alojados} estudiantes asignados en ${res.tiempoSegundos}s`,
    })
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : 'No se pudo ejecutar la asignación.'
    toast.error('Error al ejecutar', { description: error.value })
  } finally {
    cargando.value = false
  }
}

watch(() => props.proceso, () => {
  resultado.value = null
  error.value = ''
})
</script>

<template>
  <div class="space-y-4">
    <Alert v-if="error" variant="destructive">
      <AlertCircleIcon />
      <AlertTitle>Error al ejecutar</AlertTitle>
      <AlertDescription>{{ error }}</AlertDescription>
    </Alert>

    <Card>
      <CardHeader>
        <CardTitle>6. Resolver asignación</CardTitle>
        <CardDescription>
          Ejecuta el motor de asignación con los parámetros seleccionados.
        </CardDescription>
      </CardHeader>
      <CardContent class="space-y-4">
        <div class="grid gap-4 sm:grid-cols-2">
          <div class="space-y-1.5">
            <Label>Algoritmo</Label>
            <div class="space-y-1">
              <label class="flex items-center gap-2 text-sm cursor-pointer">
                <input v-model="algoritmo" type="radio" value="VORAZ" class="size-4 rounded border-input" />
                Voraz
              </label>
              <label class="flex items-center gap-2 text-sm cursor-pointer">
                <input v-model="algoritmo" type="radio" value="VORAZ_REPARADO" class="size-4 rounded border-input" />
                Voraz reparado
              </label>
              <label class="flex items-center gap-2 text-sm cursor-pointer">
                <input v-model="algoritmo" type="radio" value="CPSAT" class="size-4 rounded border-input" />
                CPSAT
              </label>
              <label class="flex items-center gap-2 text-sm cursor-pointer">
                <input v-model="algoritmo" type="radio" value="CPSAT_VORAZ" class="size-4 rounded border-input" />
                CPSAT + Voraz
              </label>
            </div>
          </div>
          <div class="space-y-1.5">
            <Label>Base</Label>
            <Select v-model="base">
              <SelectTrigger class="w-full"><SelectValue placeholder="Seleccionar" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="FIJANDO_BLOQUEADAS">Fijando bloqueadas</SelectItem>
                <SelectItem value="DESDE_CERO">Desde cero</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div class="grid gap-4 sm:grid-cols-2">
          <div class="space-y-1.5">
            <Label>Tiempo máximo (minutos)</Label>
            <Input v-model.number="tiempoMaximo" type="number" min="1" max="120" class="w-full" />
          </div>
          <div class="space-y-1.5">
            <Label>Estudiantes específicos (opcional)</Label>
            <p class="text-xs text-muted-foreground">
              Dejar vacío para usar todos los candidatos elegibles.
            </p>
          </div>
        </div>

        <div class="bg-muted/50 rounded p-3 text-sm">
          <p class="font-medium">Configuración actual:</p>
          <p class="text-muted-foreground">
            Algoritmo: {{ algoritmo }} | Base: {{ base }} | Tiempo máximo: {{ tiempoMaximo }} min
          </p>
        </div>

        <div class="flex justify-end">
          <Button
            :disabled="cargando || !puedeEjecutar"
            @click="ejecutar"
            class="w-full sm:w-auto"
          >
            <LoaderCircleIcon v-if="cargando" class="animate-spin" />
            <PlayIcon v-if="!cargando" />
            <span>{{ cargando ? 'Ejecutando…' : 'Ejecutar asignación' }}</span>
          </Button>
        </div>
      </CardContent>
    </Card>

    <Card v-if="resultado" class="border-green/20 bg-green/5">
      <CardHeader>
        <CardTitle>Resultado de la ejecución</CardTitle>
      </CardHeader>
      <CardContent class="grid gap-2 sm:grid-cols-4 text-sm">
        <div>
          <p class="text-muted-foreground text-xs uppercase">Estudiantes asignados</p>
          <p class="font-bold">{{ resultado.alojados }}</p>
        </div>
        <div>
          <p class="text-muted-foreground text-xs uppercase">Tiempo (segundos)</p>
          <p class="font-bold">{{ resultado.tiempoSegundos }}</p>
        </div>
        <div>
          <p class="text-muted-foreground text-xs uppercase">Estado del solver</p>
          <p class="font-bold">{{ resultado.estadoSolver }}</p>
        </div>
        <div v-if="resultado.noAlojados?.length">
          <p class="text-muted-foreground text-xs uppercase">Sin asignar</p>
          <p class="font-bold text-destructive">{{ resultado.noAlojados.length }}</p>
        </div>
      </CardContent>
    </Card>
  </div>
</template>