import { useEffect } from 'react'
import { headTags, jsonLdText, type PageMeta } from '../lib/seo'

/** Applies a page's title, description, preview tags and structured data. */
export function useHead(meta: PageMeta | null) {
  const key = meta && JSON.stringify(meta)
  useEffect(() => {
    if (!key) return
    const page = JSON.parse(key) as PageMeta
    document.title = page.title
    document.head.querySelectorAll('[data-head]').forEach((el) => el.remove())
    for (const { tag, attrs } of headTags(page)) {
      const el = document.createElement(tag)
      el.setAttribute('data-head', '')
      for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v)
      document.head.append(el)
    }
    if (page.jsonLd) {
      const script = document.createElement('script')
      script.type = 'application/ld+json'
      script.setAttribute('data-head', '')
      script.textContent = jsonLdText(page.jsonLd)
      document.head.append(script)
    }
  }, [key])
}
