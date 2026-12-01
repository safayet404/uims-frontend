// Makes $t available in every template and keeps <html lang> in step with the language
export default defineNuxtPlugin((nuxtApp) => {
  const { t, locale } = useLang()
  nuxtApp.vueApp.config.globalProperties.$t = t
  document.documentElement.lang = locale.value
})
