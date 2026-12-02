<script setup lang="ts">
import type { ProcesoLeer } from '@/types/alojamiento'
import { computed, ref, watch } from 'vue'
import { CheckCircle2Icon, LoaderCircleIcon } from '@lucide/vue'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { toast } from 'vue-sonner'

const props = defineProps<{
  proceso: ProcesoLeer | null
  resultadoEjecucion: any | null
}>()
const emit = defineEmits<{
  completado: []
  listoParaRevisar: []
}>()

const cargando = ref(false)
const error = ref('')

const puedeGuardar = computed(() => Boolean(props.proceso))

async function guardar() {
  if (!props.proceso || cargando.value) return

  cargando.value = true
  error.value = ''
  try {
    // El proceso ya está en EN_REVISIÓN después de ejecutar
    // Aquí simplemente marcamos el paso como completado
    emit('completado')
    emit('listoParaRevisar')
    toast.success('Propuesta guardada para revisión')
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : 'No se pudo guardar la propuesta.'
    toast.error('Error al guardar', { description: error.value })
  } finally {
    cargando.value = false
  }
}

watch(() => props.proceso, () => {
  error.value = ''
})
</script>

<template>
  <div class="space-y-4">
    <Alert v-if="error" variant="destructive">
      <AlertCircleIcon />
      <AlertTitle>Error al guardar</AlertTitle>
      <AlertDescription>{{ error }}</AlertDescription>
    </Alert>

    <Card>
      <CardHeader>
        <CardTitle>7. Guardar propuesta</CardTitle>
        <CardDescription>
          Guarda la propuesta como EN_REVISIÓN para revisarla antes de confirmar.
        </CardDescription>
      </CardHeader>
      <CardContent class="space-y-4">
        <div v-if="resultadoEjecucion" class="bg-muted/50 rounded p-3 text-sm">
          <p class="font-medium">Resultado de la última ejecución:</p>
          <div class="grid gap-2 sm:grid-cols-4 mt-2">
            <div>
              <p class="text-muted-foreground text-xs uppercase">Asignados</p>
              <p class="font-bold">{{ resultadoEjecucion.alojados }}</p>
            </div>
            <div>
              <p class="text-muted-foreground text-xs uppercase">Tiempo (s)</p>
              <p class="font-bold">{{ resultadoEjecucion.tiempoSegundos }}</p>
            </div>
            <div>
              <p class="text-muted-foreground text-xs uppercase">Estado solver</p>
              <p class="font-bold">{{ resultadoEjecucion.estadoSolver }}</p>
            </div>
            <div v-if="resultadoEjecucion.noAlojados?.length">
              <p class="text-muted-foreground text-xs uppercase">Sin asignar</p>
              <p class="font-bold text-destructive">{{ resultadoEjecucion.noAlojados.length }}</p>
            </div>
          </div>
        </div>

        <div class="alert alert-info">
          <p class="text-sm">
            Al guardar, el proceso pasará a estado <strong>EN_REVISIÓN</strong>.
            Podrás revisar los resultados antes de confirmar definitivamente.
          </p>
        </div>

        <div class="flex justify-end">
          <Button
            :disabled="cargando || !puedeGuardar"
            @click="guardar"
            class="w-full sm:w-auto"
          >
            <LoaderCircleIcon v-if="cargando" class="animate-spin" />
            <CheckCircle2Icon v-if="!cargando" />
            <span>{{ cargando ? 'Guardando…' : 'Guardar y enviar a revisión' }}</span>
          </Button>
        </div>
      </CardContent>
    </Card>
  </div>
</template>