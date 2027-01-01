import type { AnchorHTMLAttributes } from 'react'
import { Link, useLocation } from 'react-router-dom'

/** A link to a section of the home page ("#schedule") that works from every page. */
export default function HomeLink({
  href,
  ...rest
}: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  const onHome = useLocation().pathname === '/'
  return onHome ? (
    <a href={href} {...rest} />
  ) : (
    <Link to={{ pathname: '/', hash: href }} {...rest} />
  )
}
