/**
 * YouTube sync configuration, from the build environment.
 *
 * The channel id and handle have built-in defaults (the rav's official
 * channel), so only the API key really has to be supplied. The key ships in
 * the client bundle — it must be HTTP-referrer restricted in Google Cloud.
 */

/** "הרב איתן אברהם שליט\"א - הערוץ הרשמי". */
export const DEFAULT_CHANNEL_ID = 'UCcOm8ZYWASRpKZwNvH460mw'
export const DEFAULT_HANDLE = '@הרבאיתןאברהםשליטא'

export const youtubeConfig = {
  apiKey: import.meta.env.VITE_YOUTUBE_API_KEY ?? '',
  channelId: import.meta.env.VITE_YOUTUBE_CHANNEL_ID || DEFAULT_CHANNEL_ID,
  handle: import.meta.env.VITE_YOUTUBE_HANDLE || DEFAULT_HANDLE,
}

/** Whether a live sync can run — without a key the admin button explains itself. */
export const isYouTubeConfigured = (): boolean => Boolean(youtubeConfig.apiKey)
