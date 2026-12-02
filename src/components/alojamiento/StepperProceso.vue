<script setup lang="ts">
import type { ProcesoLeer } from '@/types/alojamiento'
import { computed } from 'vue'
import {
  ArrowLeftIcon,
  BedIcon,
  CheckCircle2Icon,
  ClockIcon,
  FileTextIcon,
  HomeIcon,
  PlayIcon,
  SettingsIcon,
  UserCheckIcon,
  AlertTriangleIcon,
} from '@lucide/vue'
import { Button } from '@/components/ui/button'

interface PasoPaso {
  id: number
  label: string
  icon: any
  descripcion: string
  completado: boolean
  activo: boolean
  bloqueado: boolean
}

const props = defineProps<{
  pasos: PasoPaso[]
  pasoActivo: number
}>()

const emit = defineEmits<{
  'update:pasoActivo': (id: number) => void
}>()

const iconosPasos: Record<number, any> = {
  1: SettingsIcon,
  2: AlertTriangleIcon,
  3: UserCheckIcon,
  4: PlayIcon,
  5: BedIcon,
  6: ClockIcon,
  7: CheckCircle2Icon,
  8: FileTextIcon,
  9: HomeIcon,
}

const etiquetasPasos: Record<number, { label: string; descripcion: string }> = {
  1: { label: 'Crear proceso', descripcion: 'Nombre, tipo, período y conjunto de reglas' },
  2: { label: 'Restricciones', descripcion: 'Reglas y restricciones por cuarto' },
  3: { label: 'Candidatos', descripcion: 'Estudiantes elegibles para alojamiento' },
  4: { label: 'Prioridad', descripcion: 'Orden de asignación por prioridad' },
  5: { label: 'Cuartos', descripcion: 'Cuartos permitidos para asignación' },
  6: { label: 'Resolver', descripcion: 'Ejecutar motor de asignación' },
  7: { label: 'Guardar', descripcion: 'Guardar propuesta (EN_REVISIÓN)' },
  8: { label: 'Revisar', descripcion: 'Revisar y ajustar propuesta' },
  9: { label: 'Confirmar', descripcion: 'Confirmar proceso final' },
}

const pasosConInfo = computed(() =>
  props.pasos.map((p: PasoPaso) => ({
    ...p,
    ...etiquetasPasos[p.id],
    Icono: iconosPasos[p.id],
  }))
)

function handleClick(paso: PasoPaso) {
  if (!paso.bloqueado) {
    emit('update:pasoActivo', paso.id)
  }
}
</script>

<template>
  <div class="w-full">
    <div class="flex items-center justify-between mb-6">
      <div class="flex-1">
        <h2 class="text-lg font-bold text-slate-900">
          {{ pasosConInfo.find((p: PasoPaso) => p.id === props.pasoActivo)?.label || 'Proceso de asignación' }}
        </h2>
        <p class="text-sm text-muted-foreground">
          {{ pasosConInfo.find((p: PasoPaso) => p.id === props.pasoActivo)?.descripcion || '' }}
        </p>
      </div>
      <div class="text-right text-sm text-muted-foreground">
        Paso {{ props.pasoActivo }} de {{ props.pasos.length }}
      </div>
    </div>

    <div class="relative">
      <div
        class="absolute top-10 left-4 right-4 h-1 bg-muted rounded-full"
        :style="`width: ${((props.pasoActivo - 1) / Math.max(props.pasos.length - 1, 1)) * 100}%`"
      ></div>

      <div class="flex flex-wrap justify-center gap-4 md:gap-8 relative z-10">
        <template v-for="paso in pasosConInfo" :key="paso.id">
          <div
            :key="paso.id"
            class="flex flex-col items-center gap-2 cursor-pointer group"
            :class="{
              'text-brand-primary': paso.activo,
              'text-brand-foreground': paso.completado && !paso.activo,
              'text-muted-foreground': !paso.completado && !paso.activo,
            }"
            @click="handleClick(paso)"
            :title="paso.bloqueado ? 'Complete los pasos anteriores' : ''"
          >
            <div
              :class="[
                'relative flex h-12 w-12 items-center justify-center rounded-full border-2 transition-all',
                paso.activo
                  ? 'border-brand-primary bg-brand-primary text-brand-primary-foreground'
                  : paso.completado
                  ? 'border-brand-foreground bg-brand-foreground text-brand-primary'
                  : 'border-muted text-muted-foreground',
              ]"
            >
              <span
                :class="[
                  'absolute text-xs font-bold',
                  paso.activo || paso.completado ? 'text-brand-primary-foreground' : 'text-muted-foreground',
                ]"
              >
                {{ paso.id }}
              </span>
              <component
                :is="paso.Icono"
                class="absolute size-5"
                :class="[
                  paso.activo || paso.completado
                    ? 'text-brand-primary-foreground'
                    : 'text-muted-foreground',
                ]"
              />
            </div>
            <span
              :class="[
                'text-sm font-medium text-center max-w-[130px]',
                paso.activo ? 'text-brand-primary' : 'text-muted-foreground',
              ]"
            >
              {{ paso.label }}
            </span>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>