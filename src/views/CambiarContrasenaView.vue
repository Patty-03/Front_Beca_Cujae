<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { EyeIcon, EyeOffIcon, LoaderCircleIcon, ShieldCheckIcon, UserIcon } from '@lucide/vue'
import { toast } from 'vue-sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { apiFetch } from '@/lib/api'
import { useAuthStore } from '@/stores/auth'
import { validarContrasenaFuerte, validarCarnet } from '@/lib/validation'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const passwordActual = ref('')
const passwordNueva = ref('')
const passwordConfirmar = ref('')
const showActual = ref(false)
const showNueva = ref(false)
const showConfirmar = ref(false)

const passwordTypeActual = computed(() => (showActual.value ? 'text' : 'password'))
const passwordTypeNueva = computed(() => (showNueva.value ? 'text' : 'password'))
const passwordTypeConfirmar = computed(() => (showConfirmar.value ? 'text' : 'password'))

const errores = ref<Record<string, string>>({})

function limpiarErrores() {
  errores.value = {}
}

function validarFormulario(): boolean {
  limpiarErrores()
  let valido = true

  if (!passwordActual.value) {
    errores.value.actual = 'La contraseña actual es obligatoria.'
    valido = false
  }

  if (!passwordNueva.value) {
    errores.value.nueva = 'La contraseña nueva es obligatoria.'
    valido = false
  } else {
    try {
      validarContrasenaFuerte(passwordNueva.value)
    } catch (e) {
      errores.value.nueva = e instanceof Error ? e.message : 'Contraseña no válida.'
      valido = false
    }

    // No puede ser igual al carnet (contraseña actual inicial)
    const carnet = auth.user?.estudianteId != null ? String(auth.user.estudianteId) : ''
    if (passwordNueva.value === carnet) {
      errores.value.nueva = 'La contraseña nueva no puede ser igual a su carnet de identidad.'
      valido = false
    }
  }

  if (!passwordConfirmar.value) {
    errores.value.confirmar = 'Debe confirmar la contraseña nueva.'
    valido = false
  } else if (passwordConfirmar.value !== passwordNueva.value) {
    errores.value.confirmar = 'Las contraseñas no coinciden.'
    valido = false
  }

  return valido
}

async function handleSubmit() {
  if (!validarFormulario()) return

  auth.isLoading = true
  try {
    // Llamar al backend para cambiar la contraseña
    const respuesta = await apiFetch('/api/v1/usuarios/yo/contrasena', {
      method: 'POST',
      body: JSON.stringify({
        contrasena_actual: passwordActual.value,
        contrasena_nueva: passwordNueva.value,
      }),
    })

    if (!respuesta.ok) {
      const data = await respuesta.json().catch(() => ({}))
      throw new Error(data.message || data.detail || 'No se pudo cambiar la contraseña.')
    }

    toast.success('Contraseña cambiada correctamente')
    auth.contrasenaVencida = false
    await router.push({ name: 'inicio' })
  } catch (caught) {
    toast.error(
      caught instanceof Error ? caught.message : 'No se pudo cambiar la contraseña.',
    )
  } finally {
    auth.isLoading = false
  }
}

const puedeCambiar = computed(() => !!passwordActual.value && !!passwordNueva.value && !!passwordConfirmar.value)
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
      <div class="mb-6 text-center">
        <div class="from-brand-navy to-brand-primary mx-auto mb-3 flex size-14 items-center justify-center rounded-2xl bg-gradient-to-tr text-white shadow-md">
          <UserIcon class="size-8" />
        </div>
        <h1 class="text-brand-navy text-xl font-bold tracking-tight">Cambiar contraseña</h1>
        <p class="text-brand-text-secondary mt-1 text-xs">
          Por motivos de seguridad, debe cambiar su contraseña antes de acceder al sistema.
        </p>
      </div>

      <form class="space-y-4" novalidate @submit.prevent="handleSubmit">
        <div>
          <Label for="contrasena-actual" class="mb-1 block text-xs font-semibold tracking-wider text-slate-700 uppercase">
            Contraseña actual
          </Label>
          <div class="relative">
            <div class="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
              <UserIcon class="size-[18px]" />
            </div>
            <Input
              id="contrasena-actual"
              v-model="passwordActual"
              :type="passwordTypeActual"
              placeholder="Su carnet de identidad"
              required
              class="focus-visible:border-brand-primary focus-visible:ring-brand-primary/20 h-12 rounded-xl border-slate-200 bg-slate-50 pr-10 pl-10 text-sm text-slate-900 transition-all placeholder:text-slate-500 focus:bg-white focus-visible:ring-2"
            />
            <button
              type="button"
              class="absolute inset-y-0 right-0 flex items-center px-3.5 text-slate-400 transition-colors hover:text-slate-600"
              :aria-label="showActual ? 'Ocultar contraseña' : 'Mostrar contraseña'"
              @click="showActual = !showActual"
            >
              <EyeOffIcon v-if="showActual" class="size-[18px]" />
              <EyeIcon v-else class="size-[18px]" />
            </button>
          </div>
          <p v-if="errores.actual" class="mt-1 text-xs text-red-600">{{ errores.actual }}</p>
        </div>

        <div>
          <Label for="contrasena-nueva" class="mb-1 block text-xs font-semibold tracking-wider text-slate-700 uppercase">
            Contraseña nueva
          </Label>
          <div class="relative">
            <div class="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
              <UserIcon class="size-[18px]" />
            </div>
            <Input
              id="contrasena-nueva"
              v-model="passwordNueva"
              :type="passwordTypeNueva"
              placeholder="Mínimo 8 caracteres, mayúscula, minúscula, número y símbolo"
              required
              class="focus-visible:border-brand-primary focus-visible:ring-brand-primary/20 h-12 rounded-xl border-slate-200 bg-slate-50 pr-10 pl-10 text-sm text-slate-900 transition-all placeholder:text-slate-500 focus:bg-white focus-visible:ring-2"
            />
            <button
              type="button"
              class="absolute inset-y-0 right-0 flex items-center px-3.5 text-slate-400 transition-colors hover:text-slate-600"
              :aria-label="showNueva ? 'Ocultar contraseña' : 'Mostrar contraseña'"
              @click="showNueva = !showNueva"
            >
              <EyeOffIcon v-if="showNueva" class="size-[18px]" />
              <EyeIcon v-else class="size-[18px]" />
            </button>
          </div>
          <p v-if="errores.nueva" class="mt-1 text-xs text-red-600">{{ errores.nueva }}</p>
          <p class="mt-1 text-xs text-muted-foreground">
            Requisitos: 8+ caracteres, una mayúscula, una minúscula, un número y un símbolo. No puede ser igual a su carnet.
          </p>
        </div>

        <div>
          <Label for="confirmar-contrasena" class="mb-1 block text-xs font-semibold tracking-wider text-slate-700 uppercase">
            Confirmar contraseña nueva
          </Label>
          <div class="relative">
            <div class="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
              <UserIcon class="size-[18px]" />
            </div>
            <Input
              id="confirmar-contrasena"
              v-model="passwordConfirmar"
              :type="passwordTypeConfirmar"
              placeholder="Repita la contraseña nueva"
              required
              class="focus-visible:border-brand-primary focus-visible:ring-brand-primary/20 h-12 rounded-xl border-slate-200 bg-slate-50 pr-10 pl-10 text-sm text-slate-900 transition-all placeholder:text-slate-500 focus:bg-white focus-visible:ring-2"
            />
            <button
              type="button"
              class="absolute inset-y-0 right-0 flex items-center px-3.5 text-slate-400 transition-colors hover:text-slate-600"
              :aria-label="showConfirmar ? 'Ocultar contraseña' : 'Mostrar contraseña'"
              @click="showConfirmar = !showConfirmar"
            >
              <EyeOffIcon v-if="showConfirmar" class="size-[18px]" />
              <EyeIcon v-else class="size-[18px]" />
            </button>
          </div>
          <p v-if="errores.confirmar" class="mt-1 text-xs text-red-600">{{ errores.confirmar }}</p>
        </div>

        <Button
          type="submit"
          :disabled="auth.isLoading || !puedeCambiar"
          class="bg-brand-primary hover:bg-brand-primary-hover h-12 w-full cursor-pointer gap-2 rounded-xl text-sm font-semibold text-white shadow-md transition-all active:scale-95 disabled:opacity-70"
        >
          <LoaderCircleIcon v-if="auth.isLoading" class="size-[18px] animate-spin" />
          <span>{{ auth.isLoading ? 'CAMBIANDO…' : 'CAMBIAR CONTRASEÑA' }}</span>
        </Button>
      </form>
    </main>
  </div>
</template>