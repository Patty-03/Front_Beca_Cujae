import { createRouter, createWebHistory } from 'vue-router'
import { toast } from 'vue-sonner'
import type { Permission, Role } from '@/types/auth'
import { useAuthStore } from '@/stores/auth'

declare module 'vue-router' {
  interface RouteMeta {
    requiresAuth?: boolean
    permissions?: Permission[]
    roles?: Role[]
    title?: string
    description?: string
  }
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/LoginView.vue'),
      meta: { title: 'Iniciar sesiÃ³n' },
    },
    {
      path: '/',
      component: () => import('@/layouts/AppLayout.vue'),
      meta: { requiresAuth: true },
      children: [
        {
          path: '',
          name: 'inicio',
          component: () => import('@/views/HomeView.vue'),
          meta: { requiresAuth: true, title: 'Inicio' },
        },
        {
          path: 'dashboard',
          redirect: { name: 'inicio' },
        },
        {
          path: 'infraestructura',
          name: 'infraestructura',
          component: () => import('@/views/InfraestructuraDashboardView.vue'),
          meta: {
            requiresAuth: true,
            permissions: ['infraestructura:read'],
            title: 'Infraestructura',
          },
        },
        {
          path: 'deberes',
          redirect: { name: 'planificacion-deberes' },
          meta: { requiresAuth: true },
        },
        {
          path: 'planificacion-deberes',
          name: 'planificacion-deberes',
          component: () => import('@/views/PlanificacionDeberesView.vue'),
          meta: {
            requiresAuth: true,
            permissions: ['planificacion:read'],
            title: 'Planificaci?n de deberes',
          },
        },
        {
          path: 'planificacion-deberes/:periodoId',
          name: 'planificacion-periodo',
          component: () => import('@/views/PlanificacionPeriodoView.vue'),
          meta: {
            requiresAuth: true,
            permissions: ['planificacion:read'],
            title: 'Período de planificación',
          },
        },
        {
          path: 'asignacion-cuartos',
          name: 'asignacion-cuartos',
          component: () => import('@/views/AsignacionCuartosView.vue'),
          meta: {
            requiresAuth: true,
            permissions: ['alojamiento:read'],
            title: 'Asignación de cuartos',
          },
        },
        {
          path: 'asignacion-cuartos/:procesoId',
          name: 'asignacion-cuartos-proceso',
          component: () => import('@/views/AsignacionProcesoView.vue'),
          meta: {
            requiresAuth: true,
            permissions: ['alojamiento:read'],
            title: 'Proceso de asignación',
          },
        },
        {
          path: 'estudiante',
          name: 'estudiante',
          component: () => import('@/views/EstudianteView.vue'),
          meta: {
            requiresAuth: true,
            permissions: ['estudiantes:read'],
            roles: ['estudiante'],
            title: 'Mi Perfil',
          },
        },
        {
          path: 'solicitar-medio',
          name: 'solicitar-medio',
          component: () => import('@/views/SolicitarMedioView.vue'),
          meta: {
            requiresAuth: true,
            permissions: ['solicitudes-medios:crear'],
            roles: ['estudiante'],
            title: 'Solicitar medio',
          },
        },
        {
          path: 'solicitudes-medios',
          name: 'solicitudes-medios',
          component: () => import('@/views/SolicitudesMediosView.vue'),
          meta: {
            requiresAuth: true,
            permissions: ['solicitudes-medios:read'],
            roles: ['operador', 'administrador'],
            title: 'Solicitudes de medios',
          },
        },
        {
          path: 'estudiantes',
          name: 'estudiantes',
          component: () => import('@/views/EstudiantesView.vue'),
          meta: {
            requiresAuth: true,
            permissions: ['estudiantes:read'],
            roles: ['operador', 'administrador'],
            title: 'Estudiantes',
            description:
              'AquÃ­ podrÃ¡s consultar la informaciÃ³n y el estado de los estudiantes residentes.',
          },
        },
        {
          path: 'documentos-admin',
          name: 'documentos-admin',
          component: () => import('@/views/DocumentosAdminView.vue'),
          meta: {
            requiresAuth: true,
            permissions: ['documentos:manage'],
            title: 'Documentos para firma',
            description:
              'AquÃ­ puede subir documentos que los estudiantes deben firmar digitalmente.',
          },
        },
        {
          path: 'evaluaciones',
          name: 'evaluaciones',
          component: () => import('@/views/ModuloPlaceholderView.vue'),
          meta: {
            requiresAuth: true,
            roles: ['estudiante', 'operador', 'administrador'],
            title: 'Evaluaciones',
            description:
              'AquÃ­ podrÃ¡s revisar y registrar las evaluaciones realizadas a los estudiantes.',
          },
        },
        {
          path: 'avisos',
          name: 'avisos',
          component: () => import('@/views/AvisosView.vue'),
          meta: {
            requiresAuth: true,
            roles: ['estudiante'],
            title: 'Avisos',
          },
        },
        {
          path: 'documentos-estudiante',
          name: 'documentos-estudiante',
          component: () => import('@/views/ModuloPlaceholderView.vue'),
          meta: {
            requiresAuth: true,
            roles: ['estudiante'],
            title: 'Documentos',
            description: 'Tus documentos personales y de alojamiento.',
          },
        },
        {
          path: 'avisos-estudiante',
          name: 'avisos-estudiante',
          component: () => import('@/views/AvisosEstudianteView.vue'),
          meta: {
            requiresAuth: true,
            roles: ['estudiante'],
            title: 'Avisos',
          },
        },
        {
          path: 'deberes-estudiante',
          name: 'deberes-estudiante',
          component: () => import('@/views/DeberesEstudianteView.vue'),
          meta: {
            requiresAuth: true,
            roles: ['estudiante'],
            title: 'Mis deberes',
          },
        },
        {
          path: 'infraestructura/edificios',
          name: 'edificios',
          component: () => import('@/views/EdificiosView.vue'),
          meta: {
            requiresAuth: true,
            permissions: ['infraestructura:read'],
            title: 'Edificios',
          },
        },
        {
          path: 'infraestructura/inventario',
          name: 'inventario',
          component: () => import('@/views/InventarioView.vue'),
          meta: {
            requiresAuth: true,
            permissions: ['infraestructura:read'],
            title: 'Inventario de medios',
          },
        },
        {
          path: 'infraestructura/edificios/:id',
          name: 'edificio-detalle',
          component: () => import('@/views/EdificioDetalleView.vue'),
          meta: {
            requiresAuth: true,
            permissions: ['infraestructura:read'],
            title: 'Detalle del edificio',
          },
        },
        {
          path: 'superadmin',
          name: 'superadmin',
          component: () => import('@/views/SuperAdminView.vue'),
          meta: {
            requiresAuth: true,
            permissions: ['usuarios:manage'],
            title: 'Super Admin',
          },
        },
      ],
    },
    {
      path: '/cambiar-contrasena',
      name: 'cambiar-contrasena',
      component: () => import('@/views/CambiarContrasenaView.vue'),
      meta: {
        requiresAuth: true,
        title: 'Cambiar contraseña',
      },
    },
    {
      path: '/restablecer-contrasena',
      name: 'restablecer-contrasena',
      component: () => import('@/views/RestablecerContrasenaView.vue'),
      meta: {
        title: 'Restablecer contraseña',
      },
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('@/views/NotFoundView.vue'),
      meta: { title: 'PÃ¡gina no encontrada' },
    },
  ],
})

router.beforeEach(async (to) => {
  const auth = useAuthStore()
  await auth.initialize()

  // Si el usuario debe cambiar su contraseña, obligarlo a ir a /cambiar-contrasena
  if (auth.isAuthenticated && auth.contrasenaVencida && to.name !== 'cambiar-contrasena') {
    return { name: 'cambiar-contrasena' }
  }

  if (to.name === 'login' && auth.isAuthenticated) {
    return { name: 'inicio' }
  }

  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }

  if (to.meta.permissions?.some((permission) => !auth.can(permission))) {
    toast.warning('No tienes permisos para acceder a esta sección.')
    return { name: 'inicio' }
  }

  if (to.meta.roles?.length && !to.meta.roles.some((role) => auth.hasRole(role))) {
    toast.warning('No tienes permisos para acceder a esta sección.')
    return { name: 'inicio' }
  }

  return true
})

router.afterEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} Â· Residencia CUJAE` : 'Residencia CUJAE'
})

export default router
