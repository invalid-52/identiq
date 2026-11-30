import { IdentiqMark } from '../branding/IdentiqMark'
import type { WorkspaceId } from '../../types/identity'

interface FooterProps {
  onNavigate: (ws: WorkspaceId) => void
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <div className="site-footer__left">
          <div className="site-footer__brand">
            <IdentiqMark size={18} />
            <span className="site-footer__title">IDENTIQ</span>
            <span className="site-footer__sep">/</span>
            <span className="site-footer__tagline">
              Identity is infinite. Create yours.
            </span>
          </div>
          <p className="site-footer__meta">
            Local-first digital identity studio · Optional AI refinement.
          </p>
        </div>

        <div className="site-footer__right">
          <div className="site-footer__links" aria-label="Footer navigation">
            <button type="button" className="footer-nav-btn" onClick={() => onNavigate('discover')}>
              Discover
            </button>
            <button type="button" className="footer-nav-btn" onClick={() => onNavigate('studio')}>
              Studio
            </button>
            <button type="button" className="footer-nav-btn" onClick={() => onNavigate('fusion')}>
              Fusion Lab
            </button>
            <button type="button" className="footer-nav-btn" onClick={() => onNavigate('vault')}>
              Vault
            </button>
          </div>
          <p className="site-footer__rhliverse">
            Crafted by <strong>RHLIVERSE</strong>
          </p>
        </div>
      </div>
    </footer>
  )
}
