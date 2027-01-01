import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import BottomBar from './BottomBar'
import Footer from './Footer'
import Navbar from './Navbar'
import TopBar from './TopBar'

/** The frame around every public page. Off the home page, "תרומה" leads to its form. */
export default function SiteLayout({
  onDonate,
  children,
}: {
  onDonate?: () => void
  children: ReactNode
}) {
  const navigate = useNavigate()
  const donate = onDonate ?? (() => navigate('/#donate'))
  return (
    <div className="min-h-screen pb-[calc(3.75rem+env(safe-area-inset-bottom))] sm:pb-0">
      <TopBar />
      <Navbar onDonate={donate} />
      <main>{children}</main>
      <Footer onDonate={donate} />
      {/* Reserves its own space at the bottom of the page, above. */}
      <BottomBar onDonate={donate} />
    </div>
  )
}
