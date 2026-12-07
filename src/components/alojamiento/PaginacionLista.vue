<script setup lang="ts">
import { computed } from 'vue'
import { ChevronLeftIcon, ChevronRightIcon } from '@lucide/vue'
import { Button } from '@/components/ui/button'

const props = withDefaults(defineProps<{ total: number; tamano?: number }>(), { tamano: 10 })
const pagina = defineModel<number>('pagina', { default: 1 })

const totalPaginas = computed(() => Math.max(1, Math.ceil(props.total / props.tamano)))
const inicio = computed(() => (props.total === 0 ? 0 : (pagina.value - 1) * props.tamano + 1))
const fin = computed(() => Math.min(props.total, pagina.value * props.tamano))
</script>

<template>
  <div
    v-if="total > tamano"
    class="flex flex-wrap items-center justify-between gap-2 pt-3"
  >
    <span class="text-muted-foreground text-xs">
      Mostrando {{ inicio }}–{{ fin }} de {{ total }}
    </span>
    <div class="flex items-center gap-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        :disabled="pagina <= 1"
        @click="pagina -= 1"
      >
        <ChevronLeftIcon />
        Anterior
      </Button>
      <span class="text-muted-foreground text-xs whitespace-nowrap">
        Página {{ pagina }} de {{ totalPaginas }}
      </span>
      <Button
        type="button"
        variant="outline"
        size="sm"
        :disabled="pagina >= totalPaginas"
        @click="pagina += 1"
      >
        Siguiente
        <ChevronRightIcon />
      </Button>
    </div>
  </div>
</template>
