<script setup lang="ts">
import type { ProcesoLeer, RestriccionLeer } from '@/types/alojamiento'
import { computed, ref, watch } from 'vue'
import { PlusIcon, Trash2Icon } from '@lucide/vue'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  agregarRestricciones,
  listarRestricciones,
  quitarRestriccion,
} from '@/services/alojamiento'
import { toast } from 'vue-sonner'

const props = defineProps<{
  proceso: ProcesoLeer | null
  restricciones: RestriccionLeer[]
}>()
const emit = defineEmits<{
  completado: []
  actualizado: []
}>()

const cargando = ref(false)
const error = ref('')
const cuartoIds = ref<number[]>([])
const conjuntoReglaId = ref<number | null>(null)
const relajable = ref(false)
const exclusiva = ref(false)

const esValido = computed(() => {
  return Boolean(conjuntoReglaId.value && cuartoIds.value.length > 0)
})

async function cargar() {
  if (!props.proceso) return
  cargando.value = true
  try {
    const lista = await listarRestricciones(props.proceso.id)
    // Emitir para que el padre actualice su estado
    emit('actualizado')
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : 'No se pudo cargar las restricciones.'
  } finally {
    cargando.value = false
  }
}

async function agregar() {
  if (!esValido.value || !props.proceso) return
  cargando.value = true
  try {
    await agregarRestricciones(props.proceso.id, {
      conjuntoReglaId: conjuntoReglaId.value!,
      cuartoIds: [...cuartoIds.value],
      relajable: relajable.value,
      exclusiva: exclusiva.value,
    })
    toast.success('Restricción agregada')
    cuartoIds.value = []
    relajable.value = false
    exclusiva.value = false
    emit('actualizado')
    emit('completado')
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : 'No se pudo agregar la restricción.'
  } finally {
    cargando.value = false
  }
}

async function quitar(id: number) {
  if (!props.proceso) return
  cargando.value = true
  try {
    await quitarRestriccion(props.proceso.id, id)
    toast.success('Restricción eliminada')
    emit('actualizado')
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : 'No se pudo eliminar la restricción.'
  } finally {
    cargando.value = false
  }
}

watch(() => props.proceso, () => {
  if (props.proceso) {
    conjuntoReglaId.value = props.proceso.conjuntoReglaId
    void cargar()
  }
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
        <CardTitle>2. Establecer restricciones</CardTitle>
        <CardDescription>
          Asocia cuartos a reglas de asignación (obligatorias o deseables).
        </CardDescription>
      </CardHeader>
      <CardContent class="space-y-4">
        <div v-if="props.proceso" class="grid gap-4 sm:grid-cols-2">
          <div class="space-y-1.5">
            <Label>Conjunto de reglas</Label>
            <div class="flex items-center gap-2">
              <span class="text-sm font-medium">
                {{ props.proceso.conjunto }} (v{{ props.proceso.conjuntoVersion }})
              </span>
            </div>
          </div>
          <div class="space-y-1.5">
            <Label>Cuartos</Label>
            <div class="h-64 overflow-y-auto border rounded p-2 text-sm">
              <div v-for="c in restricciones" :key="c.cuartoId" class="flex items-center justify-between p-2 bg-muted/50 rounded">
                <span>{{ c.cuarto }}</span>
                <span class="text-xs text-muted-foreground">{{ c.conjunto }}</span>
              </div>
            </div>
          </div>
        </div>

        <div class="space-y-1.5">
          <Label>Tipo de restricción</Label>
          <div class="flex gap-2">
            <label class="flex items-center gap-2 text-sm cursor-pointer">
              <input v-model="relajable" type="checkbox" class="size-4 rounded border-input" />
              Deseable (relajable)
            </label>
            <label class="flex items-center gap-2 text-sm cursor-pointer">
              <input v-model="exclusiva" type="checkbox" class="size-4 rounded border-input" />
              Exclusiva
            </label>
          </div>
        </div>

        <div class="flex justify-end">
          <Button
            :disabled="!esValido || cargando"
            @click="agregar"
            class="w-full sm:w-auto"
          >
            <PlusIcon v-if="!cargando" />
            <span>{{ cargando ? 'Agregando…' : 'Agregar restricción' }}</span>
          </Button>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Cuarto</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead class="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow v-if="props.restricciones.length === 0">
              <TableCell colspan="3" class="text-muted-foreground py-6 text-center">
                Sin restricciones configuradas.
              </TableCell>
            </TableRow>
            <TableRow v-for="r in props.restricciones" :key="r.id">
              <TableCell class="font-medium">{{ r.cuarto }}</TableCell>
              <TableCell>
                <div class="flex flex-wrap gap-1">
                  <Badge :variant="r.relajable ? 'outline' : 'secondary'">
                    {{ r.relajable ? 'Deseable' : 'Obligatoria' }}
                  </Badge>
                  <Badge v-if="r.exclusiva" variant="destructive">Exclusiva</Badge>
                </div>
              </TableCell>
              <TableCell class="text-right">
                <Button variant="ghost" size="icon-sm" @click="quitar(r.id)">
                  <Trash2Icon />
                </Button>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  </div>
</template>