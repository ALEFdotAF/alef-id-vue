export const ALEF_LOCALES = ['en', 'ps', 'da', 'ru', 'zh-CN'] as const

export type ALEFLocale = (typeof ALEF_LOCALES)[number]
export type ALEFTextDirection = 'ltr' | 'rtl'

export interface ALEFMessages {
  continueWith: string
  redirecting: string
  defaultUser: string
  signedIn: string
  continueAs: string
  signOut: string
  profile: string
  language: string
}

export const ALEF_LOCALE_NATIVE_NAMES: Record<ALEFLocale, string> = {
  en: 'English',
  ps: 'پښتو',
  da: 'دری',
  ru: 'Русский',
  'zh-CN': '简体中文',
}

const messages: Record<ALEFLocale, ALEFMessages> = {
  en: {
    continueWith: 'Continue with ALEF ID',
    redirecting: 'Redirecting to ALEF ID…',
    defaultUser: 'ALEF ID user',
    signedIn: 'Signed in with ALEF ID',
    continueAs: 'Continue as {name}',
    signOut: 'Sign out',
    profile: 'ALEF ID profile',
    language: 'Language',
  },
  ps: {
    continueWith: 'د ALEF ID سره دوام ورکړئ',
    redirecting: 'ALEF ID ته لېږدول کېږي…',
    defaultUser: 'د ALEF ID کارن',
    signedIn: 'د ALEF ID سره ننوتلی',
    continueAs: 'د {name} په توګه دوام',
    signOut: 'وتل',
    profile: 'د ALEF ID پېژندڅېره',
    language: 'ژبه',
  },
  da: {
    continueWith: 'ادامه با ALEF ID',
    redirecting: 'در حال انتقال به ALEF ID…',
    defaultUser: 'کاربر ALEF ID',
    signedIn: 'با ALEF ID وارد شده‌اید',
    continueAs: 'ادامه به‌عنوان {name}',
    signOut: 'خروج',
    profile: 'نمایه ALEF ID',
    language: 'زبان',
  },
  ru: {
    continueWith: 'Продолжить с ALEF ID',
    redirecting: 'Перенаправление в ALEF ID…',
    defaultUser: 'Пользователь ALEF ID',
    signedIn: 'Вход выполнен через ALEF ID',
    continueAs: 'Продолжить как {name}',
    signOut: 'Выйти',
    profile: 'Профиль ALEF ID',
    language: 'Язык',
  },
  'zh-CN': {
    continueWith: '使用 ALEF ID 继续',
    redirecting: '正在跳转到 ALEF ID…',
    defaultUser: 'ALEF ID 用户',
    signedIn: '已通过 ALEF ID 登录',
    continueAs: '以 {name} 继续',
    signOut: '退出登录',
    profile: 'ALEF ID 资料',
    language: '语言',
  },
}

export function isALEFLocale(value: string): value is ALEFLocale {
  return (ALEF_LOCALES as readonly string[]).includes(value)
}

export function resolveALEFLocale(input?: string | null): ALEFLocale {
  if (input === undefined || input === null) return 'en'
  const normalized = input.trim().replaceAll('_', '-')
  if (normalized === '') return 'en'
  const lower = normalized.toLowerCase()
  if (lower === 'zh' || lower === 'zh-cn' || lower === 'zh-hans' || lower.startsWith('zh-hans-') || lower.startsWith('zh-cn-')) {
    return 'zh-CN'
  }
  if (isALEFLocale(normalized)) return normalized
  const base = lower.split('-')[0]
  if (base === 'en' || base === 'ps' || base === 'da' || base === 'ru') return base
  return 'en'
}

export function readHostLocale(): ALEFLocale {
  if (typeof document === 'undefined') return 'en'
  return resolveALEFLocale(document.documentElement.lang)
}

export function localeDirection(locale: ALEFLocale): ALEFTextDirection {
  return locale === 'ps' || locale === 'da' ? 'rtl' : 'ltr'
}

export function alefMessages(locale: ALEFLocale): ALEFMessages {
  return messages[locale]
}

export function formatALEFMessage(template: string, values: Record<string, string>): string {
  return template.replaceAll(/\{([A-Za-z]+)\}/g, (match, key: string) => values[key] ?? match)
}
