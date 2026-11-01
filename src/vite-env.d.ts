/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_DATA_PROVIDER?: 'local' | 'firebase'
  readonly VITE_ADMIN_PASSCODE?: string
  readonly VITE_NEDARIM_API_VALID?: string
  readonly VITE_FB_API_KEY: string
  readonly VITE_FB_AUTH_DOMAIN: string
  readonly VITE_FB_PROJECT_ID: string
  readonly VITE_FB_STORAGE_BUCKET: string
  readonly VITE_FB_SENDER_ID: string
  readonly VITE_FB_APP_ID: string
  readonly VITE_FB_MEASUREMENT_ID?: string
  /** YouTube Data API v3 browser key — MUST be HTTP-referrer restricted (it ships in the bundle). */
  readonly VITE_YOUTUBE_API_KEY?: string
  readonly VITE_YOUTUBE_CHANNEL_ID?: string
  readonly VITE_YOUTUBE_HANDLE?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
