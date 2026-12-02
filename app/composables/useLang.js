import bn from '~/locales/bn'

// Interface language. The English text itself is the key: t('Save') shows
// "Save" in English and the bn.js entry in Bangla, falling back to English
// when a line has no translation yet. {name} placeholders are filled from params.
// Templates can use $t (plugins/i18n.client.js), scripts use t from here.
export const LOCALES = [
  { code: 'en', label: 'English' },
  { code: 'bn', label: 'বাংলা' },
]
const STORAGE_KEY = 'unicore_lang'

// Section names come from the API as "Class 6 – A · Science (Morning)": translate the parts
const GROUP_NAME = /^(.+?) – (.+?)(?: · (\w+))?(?: \((\w+)\))?$/
const groupName = (text) => {
  const m = GROUP_NAME.exec(text)
  if (!m || !(m[1] in bn)) return null
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1)
  return `${bn[m[1]]} – ${m[2]}${m[3] ? ` · ${bn[cap(m[3])] ?? m[3]}` : ''}${m[4] ? ` (${bn[`${cap(m[4])} shift`] ?? bn[cap(m[4])] ?? m[4]})` : ''}`
}

const fill = (text, params) => (params
  ? text.replace(/\{(\w+)\}/g, (m, key) => (params[key] ?? m))
  : text)

export const useLang = () => {
  const config = useRuntimeConfig()
  const locale = useState('locale', () => {
    const saved = import.meta.client ? localStorage.getItem(STORAGE_KEY) : null
    const fallback = config.public.defaultLocale
    return LOCALES.some(l => l.code === saved) ? saved : (LOCALES.some(l => l.code === fallback) ? fallback : 'en')
  })

  const isBn = computed(() => locale.value === 'bn')

  const t = (text, params) => fill(locale.value === 'bn' ? (bn[text] ?? groupName(text) ?? text) : text, params)

  const setLocale = (code) => {
    if (!LOCALES.some(l => l.code === code)) return
    locale.value = code
    localStorage.setItem(STORAGE_KEY, code)
    document.documentElement.lang = code
  }
  const toggle = () => setLocale(isBn.value ? 'en' : 'bn')

  // "10:00" → "10:00 AM", or in Bangla "সকাল ১০:০০" (same words as the printed admit cards)
  const formatTime = (time) => {
    if (!time) return ''
    const [h, m] = time.split(':').map(Number)
    if (!isBn.value) return new Date(2000, 0, 1, h, m).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
    const part = h < 12 ? 'সকাল' : h < 15 ? 'দুপুর' : h < 18 ? 'বিকাল' : 'সন্ধ্যা'
    const digits = s => s.replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d])
    return `${part} ${digits(`${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')}`)}`
  }

  return { locale, isBn, t, setLocale, toggle, formatTime }
}
