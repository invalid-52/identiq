import { useState } from 'react'
import {
  Bookmark,
  Compass,
  Download,
  Layers,
  Menu,
  Moon,
  Sparkles,
  Sun,
  UserCircle2,
  Wand2,
  X,
} from 'lucide-react'
import { IdentiqWordmark } from '../branding/IdentiqWordmark'
import type { AppearanceMode, WorkspaceId } from '../../types/identity'

interface NavbarProps {
  workspace: WorkspaceId
  onNavigate: (ws: WorkspaceId) => void
  appearance: AppearanceMode
  onToggleAppearance: () => void
  reducedMotion: boolean
  onToggleReducedMotion: () => void
  vaultCount: number
}

const NAV_ITEMS: { id: WorkspaceId; label: string; icon: typeof Compass }[] = [
  { id: 'discover', label: 'Discover', icon: Compass },
  { id: 'studio', label: 'Studio', icon: Wand2 },
  { id: 'fusion', label: 'Fusion Lab', icon: Layers },
  { id: 'avatar', label: 'Avatar Studio', icon: UserCircle2 },
  { id: 'vault', label: 'Vault', icon: Bookmark },
  { id: 'export', label: 'Export', icon: Download },
]

export function Navbar({
  workspace,
  onNavigate,
  appearance,
  onToggleAppearance,
  reducedMotion,
  onToggleReducedMotion,
  vaultCount,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false)

  const handleSelect = (id: WorkspaceId) => {
    onNavigate(id)
    setMobileOpen(false)
  }

  return (
    <header className="site-header">
      <div className="site-header__inner">
        <a
          href="#discover"
          className="site-header__brand"
          onClick={(e) => {
            e.preventDefault()
            handleSelect('discover')
          }}
          aria-label="IDENTIQ Home"
        >
          <IdentiqWordmark size="sm" />
        </a>

        <nav className="site-nav" aria-label="Primary workspaces">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const isActive = workspace === item.id
            return (
              <button
                key={item.id}
                type="button"
                className={`site-nav__item ${isActive ? 'is-active' : ''}`}
                onClick={() => handleSelect(item.id)}
                aria-current={isActive ? 'page' : undefined}
              >
                <Icon size={14} aria-hidden="true" />
                <span>{item.label}</span>
                {item.id === 'vault' && vaultCount > 0 && (
                  <span className="nav-badge">{vaultCount}</span>
                )}
              </button>
            )
          })}
        </nav>

        <div className="site-header__actions">
          <button
            type="button"
            className="icon-pill"
            onClick={onToggleReducedMotion}
            aria-pressed={reducedMotion}
            title={reducedMotion ? 'Motion reduced (click to enable full motion)' : 'Reduce motion'}
            aria-label="Toggle reduced motion"
          >
            <Sparkles size={14} aria-hidden="true" />
            <span className="hide-sm">{reducedMotion ? 'Calm' : 'Motion'}</span>
          </button>

          <button
            type="button"
            className="icon-pill"
            onClick={onToggleAppearance}
            aria-label={`Switch to ${appearance === 'dark' ? 'light' : 'dark'} mode`}
            title={`Switch to ${appearance === 'dark' ? 'light' : 'dark'} appearance`}
          >
            {appearance === 'dark' ? (
              <Sun size={14} aria-hidden="true" />
            ) : (
              <Moon size={14} aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            className="btn btn-cta-nav hide-sm"
            onClick={() =>
              handleSelect(workspace === 'studio' ? 'export' : 'studio')
            }
          >
            {workspace === 'studio' ? 'Export identity' : 'Launch Studio'}
          </button>

          <button
            type="button"
            className="icon-pill mobile-menu-btn"
            onClick={() => setMobileOpen((o) => !o)}
            aria-expanded={mobileOpen}
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav className="mobile-drawer" aria-label="Mobile navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const isActive = workspace === item.id
            return (
              <button
                key={item.id}
                type="button"
                className={`mobile-drawer__item ${isActive ? 'is-active' : ''}`}
                onClick={() => handleSelect(item.id)}
              >
                <Icon size={16} aria-hidden="true" />
                <span>{item.label}</span>
                {item.id === 'vault' && vaultCount > 0 && (
                  <span className="nav-badge">{vaultCount}</span>
                )}
              </button>
            )
          })}
        </nav>
      )}
    </header>
  )
}
