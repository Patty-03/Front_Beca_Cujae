<script setup lang="ts">
import type { ProcesoLeer } from '@/types/alojamiento'
import { computed, ref, watch } from 'vue'
import { ListChecksIcon } from '@lucide/vue'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from 'vue-sonner'

const props = defineProps<{
  proceso: ProcesoLeer | null
}>()
const emit = defineEmits<{
  completado: []
}>()

const cargando = ref(false)
const error = ref('')

const sentido = ref<'ASC' | 'DESC'>('ASC')
const nivelAgrupamiento = ref<number | undefined>(undefined)
const parametro = ref<number | undefined>(undefined)
const orden = ref<number | undefined>(undefined)

const esValido = computed(() => {
  return Boolean(orden.value && orden.value >= 1 && parametro.value && parametro.value > 0)
})

async function cargar() {
  cargando.value = true
  error.value = ''
  try {
    // Cargar configuración de prioridades del conjunto de reglas
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : 'No se pudo cargar la configuración de prioridades.'
  } finally {
    cargando.value = false
  }
}

async function guardarPrioridad() {
  if (!esValido.value || !props.proceso) return
  cargando.value = true
  try {
    // Guardar configuración de prioridad
    toast.success('Prioridad configurada')
    emit('completado')
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : 'No se pudo guardar la prioridad.'
  } finally {
    cargando.value = false
  }
}

watch(() => props.proceso, () => {
  void cargar()
})
</script>

<template>
  <div class="space-y-4">
    <Alert v-if="error" variant="destructive">
      <AlertCircleIcon />
      <AlertTitle>Error</AlertTitle>
      <AlertDescription>{{ error }}</AlertDescription>
    </Alert>

    <Card>
      <CardHeader>
        <CardTitle>4. Ordenar por prioridad</CardTitle>
        <CardDescription>
          Define el orden de asignación según prioridades y reglas de agrupación.
        </CardDescription>
      </CardHeader>
      <CardContent class="space-y-4">
        <div class="grid gap-4 sm:grid-cols-2">
          <div class="space-y-1.5">
            <Label>Sentido</Label>
            <Select v-model="sentido">
              <SelectTrigger class="w-full"><SelectValue placeholder="Seleccionar" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ASC">Ascendente</SelectItem>
                <SelectItem value="DESC">Descendente</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div class="space-y-1.5">
            <Label>Nivel de agrupamiento</Label>
            <Select v-model="nivelAgrupamiento">
              <SelectTrigger class="w-full"><SelectValue placeholder="Seleccionar nivel" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="1">Nivel 1</SelectItem>
                <SelectItem value="2">Nivel 2</SelectItem>
                <SelectItem value="3">Nivel 3</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div class="grid gap-4 sm:grid-cols-2">
          <div class="space-y-1.5">
            <Label>Parámetro</Label>
            <Input v-model="parametro" type="number" min="1" placeholder="Ej: 1" class="w-full" />
          </div>
          <div class="space-y-1.5">
            <Label>Orden</Label>
            <Input v-model="orden" type="number" min="1" placeholder="Ej: 1" class="w-full" />
          </div>
        </div>

        <div class="bg-muted/50 rounded p-3 text-sm">
          <p class="font-medium">Resumen de prioridad:</p>
          <p class="text-muted-foreground">
            Ordenar por {{ parametro }} en sentido {{ sentido === 'ASC' ? 'ascendente' : 'descendente' }}
            con nivel de agrupamiento {{ nivelAgrupamiento || 'ninguno' }}.
          </p>
        </div>

        <div class="flex justify-end">
          <Button
            :disabled="!esValido || cargando"
            @click="guardarPrioridad"
            class="w-full sm:w-auto"
          >
            <span>{{ cargando ? 'Guardando…' : 'Guardar prioridad' }}</span>
          </Button>
        </div>
      </CardContent>
    </Card>
  </div>
</template>