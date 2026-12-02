<script setup lang="ts">
import type { ProcesoLeer } from '@/types/alojamiento'
import { computed, ref, watch } from 'vue'
import { HomeIcon, LoaderCircleIcon } from '@lucide/vue'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { apiFetch, apiJson } from '@/lib/api'
import { toast } from 'vue-sonner'

const props = defineProps<{
  proceso: ProcesoLeer | null
}>()
const emit = defineEmits<{
  completado: []
}>()

const cargando = ref(false)
const error = ref('')
const cuartos = ref<any[]>([])
const cuartosSeleccionados = ref<Set<number>>(new Set())

const esValido = computed(() => {
  return cuartosSeleccionados.value.size > 0
})

async function cargar() {
  cargando.value = true
  error.value = ''
  try {
    const response = await apiFetch('/api/v1/cuartos?activo=true')
    const lista = await apiJson<any[]>(response)
    cuartos.value = lista
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : 'No se pudo cargar los cuartos.'
  } finally {
    cargando.value = false
  }
}

function toggleCuarto(id: number) {
  if (cuartosSeleccionados.value.has(id)) {
    cuartosSeleccionados.value.delete(id)
  } else {
    cuartosSeleccionados.value.add(id)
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
        <CardTitle>5. Establecer cuartos permitidos</CardTitle>
        <CardDescription>
          Selecciona los cuartos que pueden ser asignados en este proceso.
        </CardDescription>
      </CardHeader>
      <CardContent class="space-y-4">
        <div v-if="cargando" class="text-muted-foreground flex items-center gap-2 text-sm py-6">
          <LoaderCircleIcon class="animate-spin" />
          Cargando cuartos...
        </div>

        <div v-else-if="cuartos.length === 0" class="text-muted-foreground py-6 text-center text-sm">
          No hay cuartos disponibles.
        </div>

        <Table v-else>
          <TableHeader>
            <TableRow>
              <TableHead class="w-12">Seleccionar</TableHead>
              <TableHead>Cuarto</TableHead>
              <TableHead>Edificio / Escalera</TableHead>
              <TableHead class="text-right">Capacidad</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow v-for="c in cuartos" :key="c.id">
              <TableCell>
                <input
                  type="checkbox"
                  class="border-input size-4 rounded"
                  :checked="cuartosSeleccionados.has(c.id)"
                  @change="toggleCuarto(c.id)"
                />
              </TableCell>
              <TableCell class="font-medium">{{ c.nombre }}</TableCell>
              <TableCell class="text-sm">{{ c.edificio }} / {{ c.escalera }}</TableCell>
              <TableCell class="text-right">{{ c.capacidad_maxima }}</TableCell>
            </TableRow>
          </TableBody>
        </Table>

        <div class="mt-4 flex justify-between items-center">
          <span class="text-sm text-muted-foreground">
            {{ cuartosSeleccionados.size }} cuartos seleccionados
          </span>
          <Button
            :disabled="!esValido || cargando"
            @click="emit('completado')"
            class="w-full sm:w-auto"
          >
            <span>Continuar</span>
          </Button>
        </div>
      </CardContent>
    </Card>
  </div>
</template>