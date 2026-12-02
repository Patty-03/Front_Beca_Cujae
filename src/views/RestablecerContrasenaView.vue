<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { EyeIcon, EyeOffIcon, LoaderCircleIcon, ShieldCheckIcon, UserIcon, CopyIcon } from '@lucide/vue'
import { toast } from 'vue-sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { validarCarnet } from '@/lib/validation'

const router = useRouter()

const carnet = ref('')
const mostrarContrasena = ref(false)
const contrasenaTemporal = ref('')
const cargando = ref(false)
const paso = ref<'carnet' | 'resultado'>('carnet')

const errores = ref<Record<string, string>>({})

function limpiarErrores() {
  errores.value = {}
}

function validarFormulario(): boolean {
  limpiarErrores()
  let valido = true

  if (!carnet.value) {
    errores.value.carnet = 'El carnet de identidad es obligatorio.'
    valido = false
  } else {
    try {
      validarCarnet(carnet.value)
    } catch (e) {
      errores.value.carnet = e instanceof Error ? e.message : 'Carnet no válido.'
      valido = false
    }
  }

  return valido
}

async function handleRestablecer() {
  if (!validarFormulario()) return

  cargando.value = true
  try {
    const respuesta = await fetch(`/api/v1/usuarios/${carnet.value}/restablecer-contrasena`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
    })

    if (!respuesta.ok) {
      const data = await respuesta.json().catch(() => ({}))
      throw new Error(data.message || data.detail || 'No se pudo restablecer la contraseña.')
    }

    const datos = await respuesta.json()
    contrasenaTemporal.value = datos.contrasena_temporal || ''
    paso.value = 'resultado'
  } catch (caught) {
    toast.error(
      caught instanceof Error ? caught.message : 'No se pudo restablecer la contraseña.',
    )
  } finally {
    cargando.value = false
  }
}

const copiado = ref(false)

function copiarContrasena() {
  if (!contrasenaTemporal.value) return
  navigator.clipboard.writeText(contrasenaTemporal.value)
  copiado.value = true
  toast.success('Contraseña copiada al portapapeles')
  setTimeout(() => { copiado.value = false }, 2000)
}

function irALogin() {
  void router.push({ name: 'login' })
}
</script>

<template>
  <div class="bg-brand-surface text-brand-text selection:bg-brand-primary flex min-h-svh flex-col p-4 font-sans antialiased selection:text-white sm:p-6">
    <header class="mb-4 flex w-full items-center justify-between py-2">
      <div class="flex items-center gap-2">
        <div class="bg-brand-primary flex size-8 items-center justify-center rounded-lg text-white shadow-sm">
          <ShieldCheckIcon class="size-5" />
        </div>
        <div>
          <span class="text-brand-primary block text-[10px] leading-none font-bold tracking-wider uppercase">
            CUJAE
          </span>
          <span class="text-brand-navy text-xs leading-tight font-semibold">Residencia</span>
        </div>
      </div>
    </header>

    <main class="border-brand-border m-auto flex w-full max-w-sm flex-col rounded-2xl border bg-white p-6 shadow-xl">
      <div v-if="paso === 'carnet'" class="mb-6 text-center">
        <div class="from-brand-navy to-brand-primary mx-auto mb-3 flex size-14 items-center justify-center rounded-2xl bg-gradient-to-tr text-white shadow-md">
          <UserIcon class="size-8" />
        </div>
        <h1 class="text-brand-navy text-xl font-bold tracking-tight">Restablecer contraseña</h1>
        <p class="text-brand-text-secondary mt-1 text-xs">
          Ingrese su carnet de identidad para restablecer su contraseña.
        </p>
      </div>

      <div v-else class="mb-6 text-center">
        <div class="from-brand-navy to-brand-primary mx-auto mb-3 flex size-14 items-center justify-center rounded-2xl bg-gradient-to-tr text-white shadow-md">
          <CopyIcon class="size-8" />
        </div>
        <h1 class="text-brand-navy text-xl font-bold tracking-tight">Contraseña temporal</h1>
        <p class="text-brand-text-secondary mt-1 text-xs">
          Su contraseña temporal ha sido generada. Copiela e inicie sesión.
        </p>
      </div>

      <form v-if="paso === 'carnet'" class="space-y-4" novalidate @submit.prevent="handleRestablecer">
        <div>
          <Label for="carnet" class="mb-1 block text-xs font-semibold tracking-wider text-slate-700 uppercase">
            Carnet de identidad
          </Label>
          <div class="relative">
            <div class="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
              <UserIcon class="size-[18px]" />
            </div>
            <Input
              id="carnet"
              v-model="carnet"
              type="text"
              placeholder="Ejemplo: 02110500004"
              autocomplete="username"
              required
              class="focus-visible:border-brand-primary focus-visible:ring-brand-primary/20 h-12 rounded-xl border-slate-200 bg-slate-50 pr-3 pl-10 text-sm text-slate-900 transition-all placeholder:text-slate-500 focus:bg-white focus-visible:ring-2"
            />
          </div>
          <p v-if="errores.carnet" class="mt-1 text-xs text-red-600">{{ errores.carnet }}</p>
        </div>

        <Button
          type="submit"
          :disabled="cargando"
          class="bg-brand-primary hover:bg-brand-primary-hover h-12 w-full cursor-pointer gap-2 rounded-xl text-sm font-semibold text-white shadow-md transition-all active:scale-95 disabled:opacity-70"
        >
          <LoaderCircleIcon v-if="cargando" class="size-[18px] animate-spin" />
          <span>{{ cargando ? 'RESTABLECIENDO…' : 'RESTABLECER CONTRASEÑA' }}</span>
        </Button>
      </form>

      <div v-else class="space-y-4">
        <div class="bg-muted/50 rounded-lg border p-4 text-sm">
          <p class="font-medium text-slate-900">Contraseña temporal:</p>
          <div class="flex items-center gap-2 mt-2">
            <Input
              id="contrasena-temporal"
              :value="contrasenaTemporal"
              readonly
              class="w-full bg-transparent pl-0 pr-10 text-sm font-mono text-brand-primary border-0 focus:ring-0"
            />
            <button
              type="button"
              @click="copiarContrasena"
              class="text-slate-400 hover:text-brand-primary transition-colors"
              :aria-label="copiado ? 'Copiado' : 'Copiar contraseña'"
            >
              <CopyIcon class="size-4" />
            </button>
          </div>
          <p class="text-xs text-muted-foreground mt-2">
            Use esta contraseña para iniciar sesión. Luego se le pedirá cambiarla.
          </p>
        </div>

        <Button
          type="button"
          @click="irALogin"
          variant="outline"
          class="w-full"
        >
          Ir a iniciar sesión
        </Button>
      </div>
    </main>
  </div>
</template>