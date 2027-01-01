import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { LIBRARY_PATH } from '../../lib/seo'
import { SearchIcon } from '../ui/Icons'

/** The home page's search box; results open in the library. */
export default function ShiurSearch() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const q = query.trim()
    navigate(q ? `${LIBRARY_PATH}?q=${encodeURIComponent(q)}` : LIBRARY_PATH)
  }
  return (
    <form onSubmit={submit} role="search" className="mx-auto mb-10 flex max-w-xl gap-2">
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label="חיפוש בכל השיעורים"
        placeholder="חיפוש שיעור"
        className="min-w-0 flex-1 rounded-full border border-ink/15 bg-white px-5 py-3 text-base text-ink placeholder:text-ink-muted focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20"
      />
      <button type="submit" className="btn-primary shrink-0 !px-5">
        <SearchIcon className="h-5 w-5" />
        חיפוש
      </button>
    </form>
  )
}
