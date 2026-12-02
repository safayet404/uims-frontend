// $t is added to every template by plugins/i18n.client.js (see composables/useLang.js)
export {}

declare module 'vue' {
  interface ComponentCustomProperties {
    $t: (text: string, params?: Record<string, unknown>) => string
  }
}
