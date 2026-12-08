import { computed, ref, watch } from 'vue'
import { esSoloEstudiante } from '@/lib/auth'
import { obtenerEstudiante } from '@/services/estudiantes'
import { useAuthStore } from '@/stores/auth'

const cache = new Map<number, string>()
const pendientes = new Map<number, Promise<void>>()
const estado = ref<{ id: number | null; nombre: string | null }>({ id: null, nombre: null })

function resolverNombre(id: number): Promise<void> {
  const enCache = cache.get(id)
  if (enCache) {
    estado.value = { id, nombre: enCache }
    return Promise.resolve()
  }

  const existente = pendientes.get(id)
  if (existente) return existente

  const pendiente = obtenerEstudiante(id)
    .then((detalle) => {
      const nombre = detalle?.nombre?.trim()
      if (nombre) {
        cache.set(id, nombre)
        estado.value = { id, nombre }
      }
    })
    .catch(() => {
      // Si falla, se mantiene el nombre de la sesión como respaldo.
    })
    .finally(() => {
      pendientes.delete(id)
    })

  pendientes.set(id, pendiente)
  return pendiente
}

export function useNombreUsuario() {
  const auth = useAuthStore()

  const esEstudiante = computed(() => esSoloEstudiante(auth.user?.roles ?? []))
  const estudianteId = computed(() => auth.user?.estudianteId ?? null)

  async function cargar() {
    const id = estudianteId.value
    if (id == null) {
      estado.value = { id: null, nombre: null }
      return
    }
    await resolverNombre(id)
  }

  watch(
    estudianteId,
    () => {
      void cargar()
    },
    { immediate: true },
  )

  const nombreVisible = computed(() => {
    const id = estudianteId.value
    if (id != null && estado.value.id === id && estado.value.nombre) {
      return estado.value.nombre
    }
    return auth.user?.name ?? (esEstudiante.value ? 'Estudiante' : 'Usuario')
  })

  return { nombreVisible, esEstudiante, cargar }
}
