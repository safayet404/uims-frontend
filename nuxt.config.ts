export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  ssr: false,

  modules: [
    '@nuxt/ui',
    '@pinia/nuxt',
    '@vueuse/nuxt',
    '@vercel/analytics',
    '@nuxt/eslint'
  ],

  css: ['~/assets/css/main.css'],

  // The UI is designed for light mode only: disable Nuxt UI's color mode so
  // neither the OS preference nor a previously stored choice turns it dark
  ui: {
    colorMode: false,
  },

  imports: {
    dirs: ['stores', 'composables'],
  },

  runtimeConfig: {
    public: {
      apiBase: process.env.NUXT_PUBLIC_API_BASE || 'http://localhost:8000/api',
      appName: 'Shikkhaloy',
      // Institution code this frontend opens with when the browser has none yet
      // (NUXT_PUBLIC_INSTITUTION, e.g. demo-school); links may also pass ?institution=
      institution: process.env.NUXT_PUBLIC_INSTITUTION || '',
      // Set NUXT_PUBLIC_AVATAR_UPLOADS=false where the backend has no writable disk (Vercel)
      avatarUploads: process.env.NUXT_PUBLIC_AVATAR_UPLOADS !== 'false',
      // Interface language until the user picks one: 'en' or 'bn' (NUXT_PUBLIC_DEFAULT_LOCALE)
      defaultLocale: process.env.NUXT_PUBLIC_DEFAULT_LOCALE || 'en',
    }
  },

  app: {
    head: {
      title: 'Shikkhaloy — School, College & University Management',
      link: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=Hind+Siliguri:wght@400;500;600;700&display=swap' },
      ],
    },
    pageTransition: { name: 'page', mode: 'out-in' },
  },
})