/**
 * Scheduled YouTube sync — keeps "שיעורי הרב" current without anyone pressing
 * the admin's button. Runs the same sync the admin runs and writes the same
 * `singletons/youtube` document; the site itself is unaware of the difference.
 */
import { initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import { logger } from 'firebase-functions'
import { onSchedule } from 'firebase-functions/v2/scheduler'
import { fetchJsonWith } from '../../src/services/youtube/api'
import { youtubeConfig } from '../../src/services/youtube/config'
import { runScheduledSync, type SyncStore } from '../../src/services/youtube/scheduledSync'
import type { YouTubeSync } from '../../src/types/models'

initializeApp()

const store: SyncStore = {
  async read() {
    const snap = await getFirestore().doc('singletons/youtube').get()
    return (snap.data() ?? {}) as YouTubeSync
  },
  async update(change) {
    const db = getFirestore()
    const ref = db.doc('singletons/youtube')
    await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref)
      tx.set(ref, change((snap.data() ?? {}) as YouTubeSync))
    })
  },
}

export const syncYouTube = onSchedule(
  {
    schedule: 'every 1 hours',
    timeZone: 'Asia/Jerusalem',
    region: 'europe-west1',
    memory: '256MiB',
    maxInstances: 1,
  },
  async () => {
    // The key only accepts requests from the site's own address (see .env.example).
    const fetchJson = fetchJsonWith({ headers: { Referer: 'https://birkat-avraham.com/' } })
    const count = await runScheduledSync(store, youtubeConfig, fetchJson)
    logger.info(`Synced ${count} videos`)
  },
)
