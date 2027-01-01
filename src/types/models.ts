/**
 * Domain models — the shape of the content that flows through the data provider
 * and into the UI. Collections are lists of these; `info` is a singleton.
 */

/** Fields every stored collection item carries. */
export interface Entity {
  id: string
  /** Sort position (Firestore); absent in local mode. */
  order?: number
}

/** A generic content item — a known Entity plus arbitrary schema-driven fields. */
export type Item = Entity & Record<string, unknown>

/** A one-off document (e.g. institution info). */
export type Singleton = Record<string, unknown>

export type MediaType = 'photo' | 'video'

/** One item inside a gallery album (a photo uploaded to Storage, or a video URL). */
export interface MediaEntry {
  id: string
  type: MediaType
  image?: string
  videoUrl?: string
  caption?: string
}

export interface Contact extends Entity {
  name: string
  title: string
  desc?: string
  featured?: boolean
  img?: string | null
}

export interface EventItem extends Entity {
  title: string
  date?: string
  hebrewDate?: string
  desc?: string
}

export interface GalleryItem extends Entity {
  title: string
  category: string
  /** 'photo'/'video' = a single item; 'album' = a set of `media` entries. */
  type: MediaType | 'album'
  /** Single photo, or the album cover (falls back to the first media entry). */
  image?: string
  /** An external link (YouTube…) or an uploaded video file's URL. */
  videoUrl?: string
  /** Optional custom tile preview for a video; YouTube's own frame is used when empty. */
  poster?: string
  gradient?: string
  /** Present when type === 'album'. */
  media?: MediaEntry[]
}

export interface DonationTier extends Entity {
  amount: number
  label?: string
  note?: string
  popular?: boolean
}

export interface ImpactSlide extends Entity {
  title: string
  caption?: string
  stat?: string
  statLabel?: string
  image?: string
  gradient?: string
}

/** Which part of the week a prayer belongs to (the תפילות tab groups by it). */
export type TefilaDay = 'חול' | 'שבת'

export interface ScheduleItem extends Entity {
  name: string
  time?: string
  sub?: string
  location?: string
  /** תפילות only. Older items carry it in the name instead — see lib/tefilot.ts. */
  day?: TefilaDay
}

/** A background photo for the homepage hero. */
export interface HeroImage extends Entity {
  /** Admin-list label only (e.g. "בית המדרש"). */
  title: string
  image: string
}

export interface Bulletin extends Entity {
  /** Parasha or issue name, e.g. "פרשת ראה". */
  title: string
  /** Publication date (used to surface the newest issue first). */
  date?: string
  /** The bulletin PDF (Storage URL, or a data URL in local mode). */
  pdf?: string
  /** Optional front-page cover image. */
  cover?: string
}

export interface Shiur extends Entity {
  /** Video title as it appears on the site. */
  title: string
  /** Any YouTube link — normalised to an embed URL when played. */
  videoUrl: string
  /** Topic, used for the section's filter chips. */
  category?: string
  /** Free-text period, e.g. "אב תשפ״ו" or "אוגוסט 2026". */
  date?: string
  /** Optional custom cover; YouTube's own frame is used when empty. */
  image?: string
}

/** How a synced video is presented: a full-length shiur or a vertical Short. */
export type VideoFormat = 'full' | 'short'

/** One video mirrored from the rav's YouTube channel. */
export interface SyncedVideo {
  /** YouTube's 11-character video id. */
  id: string
  title: string
  /** ISO-8601 publication timestamp, newest-first ordering key. */
  publishedAt: string
  /** Best still YouTube offers for this video. */
  thumbnail: string
  durationSeconds: number
  format: VideoFormat
  /** Playlists the video belongs to, used to resolve its topic. */
  playlistIds: string[]
  /** YouTube's description; only the archive keeps it. */
  description?: string
}

/** A playlist on the channel, and how the site presents it. */
export interface SyncedPlaylist {
  id: string
  /** Playlist name as it is on YouTube. */
  title: string
  /**
   * Topic this playlist maps to in the filter tabs. Empty string = hidden,
   * for playlists that describe a format ("שיעורים קצרים") rather than a topic.
   * Unset = fall back to the playlist's own title.
   */
  category?: string
}

/** The `youtube` singleton: everything the public section reads. */
export interface YouTubeSync {
  channelId?: string
  /** Channel handle, for the subscribe link. */
  handle?: string
  videos?: SyncedVideo[]
  playlists?: SyncedPlaylist[]
  /** ISO timestamp of the last successful sync. */
  syncedAt?: string
  /** Message from the last failed sync; cleared on success. */
  lastError?: string
}

/** The `youtubeArchive` singleton: the whole channel, for the shiurim library. */
export interface YouTubeArchive {
  videos?: SyncedVideo[]
}

export interface Notice extends Entity {
  /** Short title — used as the image alt text and in the admin list. */
  title: string
  /** The poster/flyer image (Storage URL, or a data URL in local mode). */
  image?: string
  /** Optional caption shown under the poster. */
  caption?: string
  /** Optional link the poster points to (registration form, WhatsApp…). */
  link?: string
}

export interface InfoContact {
  id: string
  label: string
  phone: string
}

export interface BankTransfer {
  accountName?: string
  /** Bank name alone, e.g. "מרכנתיל" — the site adds "(מס׳ 17)" from `bankCode`. */
  bankName?: string
  bankCode?: string
  /** Branch name alone, e.g. "אשדוד" — the site shows "740 (אשדוד)". */
  branchName?: string
  branchNumber?: string
  /**
   * Legacy free text ("מרכנתיל (מס׳ 17)", " (אשדוד) 740"), from before the split
   * fields. Read only as a fallback while the split ones were never saved.
   */
  bank?: string
  branch?: string
  account?: string
  /** Optional, for transfers from abroad — entered exactly as the bank issued it. */
  iban?: string
}

export interface InstitutionInfo {
  nameHe?: string
  tagline?: string
  ravName?: string
  ravTitle?: string
  mission?: string
  address?: string
  city?: string
  mapQuery?: string
  phone?: string
  /** A second number shown under `phone` in the footer only. */
  secondaryPhone?: string
  contacts?: InfoContact[]
  whatsappGroup?: string
  kollelEmail?: string
  bankTransfer?: BankTransfer
  nedarimMosadId?: string
  /** Registered association (עמותה) name and number, shown with the donation form. */
  amutaName?: string
  amutaNumber?: string
  /** The Section 46 tax-credit notice. Cleared = hidden (e.g. if the approval lapses). */
  taxNotice?: string
  /**
   * The PushCoins (digital tzedakah box) card in the donation section. The card
   * shows while it has a title or text; the button only with an http(s) link.
   */
  pushcoinsTitle?: string
  pushcoinsText?: string
  pushcoinsButton?: string
  pushcoinsUrl?: string
}

export interface Zmanim {
  hebrewDate: string
  gregorianDate: string
  parasha: string
  city: string
  candleLighting: string
  havdalah: string
  dafYomi: string
  /** Candle lighting / havdalah when they fall today; empty otherwise, or if the live fetch failed. */
  candlesToday?: string
  havdalahToday?: string
  yomTovToday?: boolean
  yomTovTomorrow?: boolean
}
