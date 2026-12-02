<script setup lang="ts">
import type { ProcesoLeer } from '@/types/alojamiento'
import { computed, ref, watch } from 'vue'
import { LoaderCircleIcon, UserIcon } from '@lucide/vue'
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
const estudiantes = ref<any[]>([])

const esValido = computed(() => {
  return estudiantes.value.length > 0
})

async function cargar() {
  cargando.value = true
  error.value = ''
  try {
    const response = await apiFetch('/api/v1/alojamientos/estudiantes')
    const lista = await apiJson<any[]>(response)
    estudiantes.value = lista.filter((e: any) => e.activo && e.estado !== 'VIGENTE')
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : 'No se pudo cargar los estudiantes.'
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
        <CardTitle>3. Seleccionar candidatos elegibles</CardTitle>
        <CardDescription>
          Estudiantes sin alojamiento vigente que pueden ser asignados.
        </CardDescription>
      </CardHeader>
      <CardContent class="space-y-4">
        <div v-if="cargando" class="text-muted-foreground flex items-center gap-2 text-sm py-6">
          <LoaderCircleIcon class="animate-spin" />
          Cargando estudiantes...
        </div>

        <div v-else-if="estudiantes.length === 0" class="text-muted-foreground py-6 text-center text-sm">
          No hay estudiantes elegibles para asignar.
        </div>

        <Table v-else>
          <TableHeader>
            <TableRow>
              <TableHead>Estudiante</TableHead>
              <TableHead>Carnet</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead class="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow v-for="e in estudiantes" :key="e.estudiante_id">
              <TableCell class="font-medium">{{ e.nombre }}</TableCell>
              <TableCell class="text-sm">{{ e.carnet_de_identidad }}</TableCell>
              <TableCell>
                <Badge variant="outline">{{ e.estado }}</Badge>
              </TableCell>
              <TableCell class="text-right">
                <Button variant="ghost" size="icon-sm">
                  <UserIcon />
                </Button>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>

        <div class="mt-4 flex justify-between items-center">
          <span class="text-sm text-muted-foreground">
            {{ estudiantes.length }} estudiantes elegibles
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