<script setup lang="ts">
import type { Component } from 'vue'
import { ArrowRightIcon, CheckIcon } from '@lucide/vue'

export interface PasoNavegacion {
  id: string
  titulo: string
  subtitulo: string
  icono: Component
  deshabilitado?: boolean
  completado?: boolean
}

const props = withDefaults(
  defineProps<{
    pasos: PasoNavegacion[]
    pasoActivo: string
    ariaLabel?: string
  }>(),
  { ariaLabel: 'Pasos del proceso de asignación' },
)

const emit = defineEmits<{
  'ir-paso': [id: string]
}>()

function seleccionar(paso: PasoNavegacion) {
  if (!paso.deshabilitado) {
    emit('ir-paso', paso.id)
  }
}
</script>

<template>
  <nav
    class="grid grid-cols-2 gap-2 rounded-lg border border-border bg-muted p-1.5 md:grid-cols-4"
    :aria-label="props.ariaLabel"
  >
    <button
      v-for="paso in props.pasos"
      :key="paso.id"
      type="button"
      role="tab"
      :aria-selected="props.pasoActivo === paso.id"
      :disabled="paso.deshabilitado"
      class="flex items-center gap-2 rounded-md px-3 py-2.5 text-left transition-colors duration-150"
      :class="[
        props.pasoActivo === paso.id
          ? 'bg-card text-primary shadow-sm ring-1 ring-border'
          : 'text-muted-foreground hover:bg-card/60',
        paso.deshabilitado ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
      ]"
      @click="seleccionar(paso)"
    >
      <span
        class="flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums"
        :class="[
          paso.completado
            ? 'bg-emerald-500/10 text-emerald-700'
            : props.pasoActivo === paso.id
              ? 'bg-primary text-primary-foreground'
              : 'bg-secondary text-muted-foreground',
        ]"
      >
        <CheckIcon v-if="paso.completado" class="size-3.5" />
        <component v-else :is="paso.icono" class="size-3.5" />
      </span>
      <span class="flex min-w-0 flex-col">
        <span class="truncate text-sm font-semibold leading-tight">{{ paso.titulo }}</span>
        <span class="truncate text-xs text-muted-foreground leading-tight">{{ paso.subtitulo }}</span>
      </span>
      <ArrowRightIcon v-if="props.pasoActivo === paso.id" class="ml-auto size-4 shrink-0 text-primary" />
    </button>
  </nav>
</template>
