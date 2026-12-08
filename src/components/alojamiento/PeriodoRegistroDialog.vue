<script setup lang="ts">
import type { Curso } from '@/types/alojamiento'
import { ref, watch } from 'vue'
import { AlertCircleIcon, LoaderCircleIcon } from '@lucide/vue'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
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
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { crearCurso, crearPeriodoRegistro, listarCursos } from '@/services/alojamiento'
import { toast } from 'vue-sonner'

const emit = defineEmits<{ guardado: [] }>()
const open = defineModel<boolean>('open', { default: false })

const cursos = ref<Curso[]>([])
const cargandoCursos = ref(false)
const guardando = ref(false)
const errorGuardar = ref<string | null>(null)

const form = ref({
  cursoId: 0,
  nuevoCurso: false,
  cursoNombre: '',
  cursoInicio: '',
  cursoFin: '',
  inicio: '',
  fin: '',
})

async function cargarCursos() {
  cargandoCursos.value = true
  try {
    cursos.value = await listarCursos()
    if (cursos.value.length === 0) {
      form.value.nuevoCurso = true
    } else if (!form.value.cursoId) {
      form.value.cursoId = cursos.value[0]?.id ?? 0
    }
  } catch (caught) {
    form.value.nuevoCurso = true
    toast.error('No se pudieron cargar los cursos académicos', {
      description: caught instanceof Error ? caught.message : undefined,
    })
  } finally {
    cargandoCursos.value = false
  }
}

watch(open, (valor) => {
  if (!valor) return
  form.value = {
    cursoId: 0,
    nuevoCurso: false,
    cursoNombre: '',
    cursoInicio: '',
    cursoFin: '',
    inicio: '',
    fin: '',
  }
  errorGuardar.value = null
  void cargarCursos()
})

function validar(): string | null {
  if (!form.value.nuevoCurso && !form.value.cursoId) {
    return 'Selecciona un curso académico.'
  }
  if (form.value.nuevoCurso) {
    if (!form.value.cursoNombre.trim()) return 'Indica el nombre del curso académico.'
    const inicioCurso = form.value.cursoInicio || form.value.inicio
    const finCurso = form.value.cursoFin || form.value.fin
    if (!inicioCurso || !finCurso) return 'Indica las fechas de inicio y fin del curso.'
    if (finCurso <= inicioCurso) {
      return 'La fecha fin del curso debe ser posterior a la de inicio.'
    }
  }
  if (!form.value.inicio || !form.value.fin) {
    return 'Indica las fechas de inicio y fin del período.'
  }
  if (form.value.fin <= form.value.inicio) {
    return 'La fecha fin del período debe ser posterior a la de inicio.'
  }
  return null
}

async function guardar() {
  const mensaje = validar()
  if (mensaje) {
    toast.warning(mensaje)
    return
  }
  guardando.value = true
  errorGuardar.value = null
  try {
    let cursoId = form.value.cursoId
    if (form.value.nuevoCurso) {
      const curso = await crearCurso({
        nombre: form.value.cursoNombre.trim(),
        fechaInicio: form.value.cursoInicio || form.value.inicio,
        fechaFin: form.value.cursoFin || form.value.fin,
      })
      cursoId = curso.id
    }
    await crearPeriodoRegistro({
      cursoId,
      inicio: form.value.inicio,
      fin: form.value.fin,
    })
    toast.success('Período de registro creado')
    open.value = false
    emit('guardado')
  } catch (caught) {
    const texto =
      caught instanceof Error ? caught.message : 'No se pudo crear el período de registro.'
    errorGuardar.value = texto
    toast.error('No se pudo crear el período de registro', { description: texto })
  } finally {
    guardando.value = false
  }
}
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent class="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>Nuevo período de registro</DialogTitle>
        <DialogDescription>
          Agrega un período de prematrícula para un curso académico. Si el curso aún no existe,
          puedes crearlo aquí mismo.
        </DialogDescription>
      </DialogHeader>

      <div v-if="cargandoCursos" class="text-muted-foreground flex items-center gap-2 py-4 text-sm">
        <LoaderCircleIcon class="animate-spin" />
        Cargando cursos...
      </div>

      <div v-else class="grid gap-4">
        <div v-if="cursos.length" class="flex items-center gap-2">
          <input
            id="periodo-curso-nuevo"
            v-model="form.nuevoCurso"
            type="checkbox"
            class="size-4"
          />
          <Label for="periodo-curso-nuevo" class="font-normal">
            Crear un curso académico nuevo
          </Label>
        </div>

        <div v-if="!form.nuevoCurso" class="space-y-1.5">
          <Label>Curso académico</Label>
          <Select v-model="form.cursoId">
            <SelectTrigger class="w-full">
              <SelectValue placeholder="Seleccionar curso" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem v-for="curso in cursos" :key="curso.id" :value="curso.id">
                {{ curso.nombre }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div v-else class="grid gap-4">
          <div class="space-y-1.5">
            <Label for="periodo-curso-nombre">Nombre del curso</Label>
            <Input
              id="periodo-curso-nombre"
              v-model="form.cursoNombre"
              placeholder="Ej. 2027-2028"
            />
          </div>

          <div class="grid gap-4 sm:grid-cols-2">
            <div class="space-y-1.5">
              <Label for="periodo-curso-inicio">Inicio del curso</Label>
              <Input id="periodo-curso-inicio" v-model="form.cursoInicio" type="date" />
            </div>
            <div class="space-y-1.5">
              <Label for="periodo-curso-fin">Fin del curso</Label>
              <Input id="periodo-curso-fin" v-model="form.cursoFin" type="date" />
            </div>
          </div>
          <p class="text-muted-foreground text-xs">
            Si dejas las fechas del curso vacías se usarán las del período.
          </p>
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <div class="space-y-1.5">
            <Label for="periodo-inicio">Inicio del período</Label>
            <Input id="periodo-inicio" v-model="form.inicio" type="date" />
          </div>
          <div class="space-y-1.5">
            <Label for="periodo-fin">Fin del período</Label>
            <Input id="periodo-fin" v-model="form.fin" type="date" />
          </div>
        </div>

        <Alert v-if="errorGuardar" variant="destructive">
          <AlertCircleIcon />
          <AlertTitle>No se pudo crear el período de registro</AlertTitle>
          <AlertDescription>{{ errorGuardar }}</AlertDescription>
        </Alert>
      </div>

      <DialogFooter>
        <DialogClose as-child>
          <Button type="button" variant="outline">Cancelar</Button>
        </DialogClose>
        <Button type="button" :disabled="guardando || cargandoCursos" @click="guardar">
          <LoaderCircleIcon v-if="guardando" class="animate-spin" />
          Crear período
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
