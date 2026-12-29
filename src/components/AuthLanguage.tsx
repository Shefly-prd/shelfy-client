import { useEffect } from 'react'
import { Outlet } from 'react-router-dom'
import { LanguageSelector, QuickTranslate, useT } from 'quick-translate-sdk/react'
import 'quick-translate-sdk/styles.css'
import en from '../messages/en.json'
import es from '../messages/es.json'
import fr from '../messages/fr.json'
import pt from '../messages/pt.json'
import sw from '../messages/sw.json'

declare module 'quick-translate-sdk/messages' {
  interface MessagesRegister {
    messages: typeof en
  }
}

const MESSAGES = { en, fr, es, pt, sw }
const LOCALES = Object.keys(MESSAGES)

/** Wraps the sign-in pages, the only ones that are translated. */
export function AuthLanguage() {
  // The rest of the app is in English.
  useEffect(
    () => () => {
      document.documentElement.lang = 'en'
    },
    [],
  )
  return (
    <QuickTranslate locales={LOCALES} messages={MESSAGES}>
      <Outlet />
    </QuickTranslate>
  )
}

export function AuthLanguageSelector() {
  const t = useT()
  return <LanguageSelector className="auth-language" label={t('language')} suggested={false} />
}
