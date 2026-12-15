export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[]
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed'
    platform: string
  }>
  prompt: () => Promise<void>
}

export type PwaPromptStatus = 'installed' | 'dismissed'

const PWA_PROMPT_STORAGE_KEY = 'kihannama-pwa-prompt-handled'

type DeferredPromptListener = (event: BeforeInstallPromptEvent | null) => void

let deferredPrompt: BeforeInstallPromptEvent | null = null
let handledInMemory = false
let listenersInitialized = false
const subscribers = new Set<DeferredPromptListener>()

function notifySubscribers() {
  subscribers.forEach((listener) => listener(deferredPrompt))
}

export function isStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false

  const nav = window.navigator as Navigator & { standalone?: boolean }
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    nav.standalone === true ||
    document.referrer.startsWith('android-app://')
  )
}

export function isIosDevice(): boolean {
  if (typeof window === 'undefined') return false

  const ua = window.navigator.userAgent || ''
  const isStandardIos = /iphone|ipad|ipod/i.test(ua)
  const isIpadOs =
    window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1
  const isMsStream = 'MSStream' in window

  return (isStandardIos || isIpadOs) && !isMsStream
}

export function hasHandledInstallPrompt(): boolean {
  if (handledInMemory) return true
  try {
    return window.localStorage.getItem(PWA_PROMPT_STORAGE_KEY) !== null
  } catch {
    return false
  }
}

export function markInstallPromptHandled(status: PwaPromptStatus): void {
  handledInMemory = true
  deferredPrompt = null
  try {
    window.localStorage.setItem(PWA_PROMPT_STORAGE_KEY, status)
  } catch {
    // Ignore localStorage access errors (e.g. private browsing)
  }
  notifySubscribers()
}

export function getDeferredInstallPrompt(): BeforeInstallPromptEvent | null {
  return deferredPrompt
}

export function subscribeDeferredInstallPrompt(listener: DeferredPromptListener): () => void {
  subscribers.add(listener)
  return () => {
    subscribers.delete(listener)
  }
}

export function initPwaListeners(): void {
  if (typeof window === 'undefined' || listenersInitialized) return
  listenersInitialized = true

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()

    if (isStandaloneMode() || hasHandledInstallPrompt()) {
      return
    }

    deferredPrompt = event as BeforeInstallPromptEvent
    notifySubscribers()
  })

  window.addEventListener('appinstalled', () => {
    markInstallPromptHandled('installed')
  })
}

export function registerServiceWorker(): void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return

  const register = () => {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch((err) => {
      if (import.meta.env.DEV) {
        console.warn('[PWA] Service worker registration failed:', err)
      }
    })
  }

  if (document.readyState === 'complete') {
    register()
  } else {
    window.addEventListener('load', register, { once: true })
  }
}
