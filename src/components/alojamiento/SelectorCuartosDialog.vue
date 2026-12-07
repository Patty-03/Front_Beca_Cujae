<script setup lang="ts">
import type { EdificioSeleccionable, EscaleraSeleccionable } from '@/types/infraestructura'
import { computed, ref, watch } from 'vue'
import { LoaderCircleIcon, PlusIcon, RefreshCwIcon, SearchIcon, Trash2Icon } from '@lucide/vue'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { obtenerArbolCuartosHabitables } from '@/services/infraestructura'

const open = defineModel<boolean>('open', { default: false })
const modeloValue = defineModel<number[]>('modeloValue', { default: () => [] })

const arbol = ref<EdificioSeleccionable[]>([])
const cargando = ref(false)
const error = ref('')
const edificioId = ref<number | null>(null)
const escaleraId = ref<number | null>(null)
const busqueda = ref('')
const seleccion = ref<number[]>([])

const edificioActual = computed(() => arbol.value.find((e) => e.id === edificioId.value) ?? null)
const escalerasDisponibles = computed<EscaleraSeleccionable[]>(
  () => edificioActual.value?.escaleras ?? [],
)

const cuartosVisibles = computed(() => {
  const edificio = edificioActual.value
  if (!edificio) return []
  const escaleras = escaleraId.value
    ? edificio.escaleras.filter((e) => e.id === escaleraId.value)
    : edificio.escaleras
  const termino = busqueda.value.trim().toLowerCase()
  return escaleras.flatMap((escalera) =>
    escalera.cuartos
      .filter((cuarto) => !termino || cuarto.nombre.toLowerCase().includes(termino))
      .map((cuarto) => ({ ...cuarto, escalera: escalera.nombre, escaleraId: escalera.id })),
  )
})

const seleccionCount = computed(() => seleccion.value.length)
const todosVisiblesSeleccionados = computed(
  () =>
    cuartosVisibles.value.length > 0 &&
    cuartosVisibles.value.every((cuarto) => seleccion.value.includes(cuarto.id)),
)

async function cargar() {
  cargando.value = true
  error.value = ''
  try {
    arbol.value = await obtenerArbolCuartosHabitables()
    if (!edificioId.value && arbol.value.length > 0) {
      edificioId.value = arbol.value[0]!.id
    }
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : 'No se pudieron cargar los cuartos.'
    arbol.value = []
  } finally {
    cargando.value = false
  }
}

function estaSeleccionado(id: number) {
  return seleccion.value.includes(id)
}

function toggle(id: number) {
  const idx = seleccion.value.indexOf(id)
  if (idx >= 0) seleccion.value.splice(idx, 1)
  else seleccion.value.push(id)
}

function alternarVisibles() {
  if (todosVisiblesSeleccionados.value) {
    const ids = new Set(cuartosVisibles.value.map((cuarto) => cuarto.id))
    seleccion.value = seleccion.value.filter((id) => !ids.has(id))
  } else {
    const nuevos = cuartosVisibles.value.map((cuarto) => cuarto.id)
    seleccion.value = [...new Set([...seleccion.value, ...nuevos])]
  }
}

function limpiar() {
  seleccion.value = []
}

function aplicar() {
  modeloValue.value = [...seleccion.value]
  open.value = false
}

function cancelar() {
  open.value = false
}

watch(edificioId, () => {
  escaleraId.value = null
  busqueda.value = ''
})

watch(open, (abierto) => {
  if (!abierto) return
  seleccion.value = [...(modeloValue.value ?? [])]
  void cargar()
})
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent class="flex max-h-[85vh] flex-col sm:max-w-2xl">
      <DialogHeader>
        <DialogTitle>Seleccionar cuartos</DialogTitle>
        <DialogDescription>
          Solo se muestran cuartos habitables, con plazas disponibles y en buen estado
          constructivo.
        </DialogDescription>
      </DialogHeader>

      <div class="space-y-3">
        <div class="grid gap-2 sm:grid-cols-2">
          <Select v-model="edificioId">
            <SelectTrigger class="w-full">
              <SelectValue placeholder="Edificio..." />
            </SelectTrigger>
            <SelectContent>
              <SelectItem v-for="edificio in arbol" :key="edificio.id" :value="edificio.id">
                {{ edificio.nombre }}
                <span class="text-muted-foreground">· {{ edificio.capacidad }} pl.</span>
              </SelectItem>
            </SelectContent>
          </Select>

          <Select v-model="escaleraId">
            <SelectTrigger class="w-full" :disabled="!escalerasDisponibles.length">
              <SelectValue placeholder="Todas las escaleras" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem :value="0">Todas las escaleras</SelectItem>
              <SelectItem
                v-for="escalera in escalerasDisponibles"
                :key="escalera.id"
                :value="escalera.id"
              >
                {{ escalera.nombre }}
                <span class="text-muted-foreground">· {{ escalera.cuartos.length }} cuarto(s)</span>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="relative">
          <SearchIcon
            class="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
          />
          <Input v-model="busqueda" placeholder="Buscar cuarto..." class="pl-9" />
        </div>
      </div>

      <div class="min-h-0 flex-1 overflow-y-auto rounded border">
        <div v-if="cargando" class="text-muted-foreground flex items-center gap-2 p-4 text-sm">
          <LoaderCircleIcon class="size-4 animate-spin" />
          Cargando cuartos...
        </div>
        <div v-else-if="error" class="text-destructive p-4 text-sm">{{ error }}</div>
        <div
          v-else-if="!arbol.length"
          class="text-muted-foreground p-4 text-sm"
        >
          No hay cuartos habitables con plazas disponibles.
        </div>
        <div v-else-if="!cuartosVisibles.length" class="text-muted-foreground p-4 text-sm">
          Ningún cuarto coincide con la búsqueda.
        </div>
        <div v-else class="divide-y">
          <label
            v-for="cuarto in cuartosVisibles"
            :key="cuarto.id"
            class="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm hover:bg-muted/50"
          >
            <input
              type="checkbox"
              class="size-4 rounded border-input accent-primary"
              :checked="estaSeleccionado(cuarto.id)"
              @change="toggle(cuarto.id)"
            />
            <span class="min-w-0 flex-1 truncate">
              <span class="font-medium">{{ cuarto.nombre }}</span>
              <span class="text-muted-foreground"> · {{ cuarto.escalera }}</span>
            </span>
            <Badge variant="outline" class="shrink-0">{{ cuarto.capacidadMaxima }} pl.</Badge>
          </label>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2 text-xs">
        <span class="text-muted-foreground font-medium">
          {{ seleccionCount }} cuarto(s) seleccionado(s)
        </span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          :disabled="!cuartosVisibles.length"
          @click="alternarVisibles"
        >
          <PlusIcon v-if="!todosVisiblesSeleccionados" />
          <Trash2Icon v-else />
          {{ todosVisiblesSeleccionados ? 'Quitar visibles' : 'Añadir visibles' }}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          :disabled="!seleccionCount"
          @click="limpiar"
        >
          <RefreshCwIcon />
          Limpiar
        </Button>
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" @click="cancelar">Cancelar</Button>
        <Button type="button" :disabled="!seleccionCount" @click="aplicar">
          Aplicar selección ({{ seleccionCount }})
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
