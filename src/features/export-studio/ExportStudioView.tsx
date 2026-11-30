import { useMemo, useState } from 'react'
import {
  Check,
  Copy,
  Download,
  FileCode2,
  FileJson,
  FileText,
  Image as ImageIcon,
  Info,
  Link2,
  Palette,
} from 'lucide-react'
import { AvatarRenderer } from '../../components/generative/AvatarRenderer'
import {
  buildIdentityCardSvg,
  buildMarkdownProfileKit,
  buildPaletteExportData,
  buildPlainTextPersona,
  downloadTextFile,
  exportAvatarPngFile,
  exportAvatarSvgFile,
  renderSvgToPngAndDownload,
} from '../../services/exports/exportService'
import { buildShareUrl } from '../../services/sharing/shareService'
import type { IdentityStore } from '../../hooks/useIdentityStore'
import type { ExportPreset, PlatformId } from '../../types/identity'

interface ExportStudioViewProps {
  store: IdentityStore
}

const PLATFORMS: { id: PlatformId; label: string; contextNote: string }[] = [
  { id: 'instagram', label: 'Instagram', contextNote: 'Social bio card · 150-char ideal' },
  { id: 'discord', label: 'Discord', contextNote: 'Profile popout · Roles & traits' },
  { id: 'github', label: 'GitHub', contextNote: 'Developer profile header' },
  { id: 'x', label: 'X', contextNote: 'Microblogging bio · 160-char limit' },
  { id: 'portfolio', label: 'Portfolio', contextNote: 'Hero editorial introduction' },
  { id: 'gaming', label: 'Gaming', contextNote: 'Player card & squad tag' },
  { id: 'creator', label: 'Creator', contextNote: 'Channel & newsletter header' },
]

const PRESETS: { id: ExportPreset; label: string; w: number; h: number }[] = [
  { id: 'landscape-showcase', label: 'Landscape Showcase (1200×740)', w: 1200, h: 740 },
  { id: 'square-card', label: 'Square Profile Card (1080×1080)', w: 1080, h: 1080 },
  { id: 'portrait-story', label: 'Portrait Story Card (1080×1920)', w: 1080, h: 1920 },
]

export function ExportStudioView({ store }: ExportStudioViewProps) {
  const { persona, config } = store

  const [platform, setPlatform] = useState<PlatformId>(config.platformPreference || 'portfolio')
  const [preset, setPreset] = useState<ExportPreset>('landscape-showcase')
  const [includeBranding, setIncludeBranding] = useState(true)
  const [includeCustomWordsInLink, setIncludeCustomWordsInLink] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)

  const cardSvg = useMemo(
    () => buildIdentityCardSvg(persona, preset, includeBranding),
    [persona, preset, includeBranding],
  )

  const shareUrl = useMemo(
    () => buildShareUrl(config, includeCustomWordsInLink, 'studio'),
    [config, includeCustomWordsInLink],
  )

  const activePresetMeta = PRESETS.find((p) => p.id === preset) ?? PRESETS[0]
  const slug = persona.username.replace(/[^a-z0-9_-]/gi, '-').toLowerCase()

  const handleDownloadCardPng = async () => {
    const ok = await renderSvgToPngAndDownload(
      cardSvg,
      activePresetMeta.w,
      activePresetMeta.h,
      `identiq-${slug}-${preset}.png`,
    )
    store.showToast(ok ? 'Downloaded PNG Identity Card' : 'PNG rendering failed in browser')
  }

  const handleDownloadAvatarPng = async () => {
    const ok = await exportAvatarPngFile(
      persona.avatar,
      `identiq-avatar-${slug}.png`,
    )
    store.showToast(ok ? 'Downloaded Avatar PNG' : 'PNG rendering failed in browser')
  }

  const handleCopyShareUrl = async () => {
    const ok = await store.copyToClipboard(shareUrl, 'Shareable seed URL copied')
    if (ok) {
      setCopiedLink(true)
      setTimeout(() => setCopiedLink(false), 1600)
    }
  }

  return (
    <div className="export-page">
      <div className="studio-header">
        <div>
          <p className="section-eyebrow">PLATFORM &amp; EXPORT STUDIO / 05</p>
          <h1 className="studio-title">Preview and ship your identity.</h1>
          <p className="studio-sub">
            Inspect how your identity adapts across social &amp; creative
            platforms, then export high-resolution cards, avatars, or structured kits.
          </p>
        </div>
      </div>

      <div className="export-grid">
        {/* LEFT: Platform Preview Studio */}
        <section className="studio-panel platform-preview-panel">
          <div className="panel-head">
            <span className="control-label">PLATFORM PREVIEW STUDIO</span>
            <span className="hint-text">Illustrative layout only</span>
          </div>

          <div className="category-pills" role="tablist" aria-label="Select platform preview">
            {PLATFORMS.map((p) => (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={platform === p.id}
                className={`cat-pill ${platform === p.id ? 'is-active' : ''}`}
                onClick={() => setPlatform(p.id)}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div
            className={`platform-mockup platform-${platform}`}
            style={
              {
                '--p-c0': persona.palette[0],
                '--p-c1': persona.palette[1],
                '--p-c2': persona.palette[2],
                '--p-c3': persona.palette[3],
              } as React.CSSProperties
            }
          >
            <div className="platform-banner" />
            <div className="platform-body">
              <div className="platform-avatar-row">
                <AvatarRenderer config={persona.avatar} size={68} />
                <span className="platform-follow-pill">
                  {PLATFORMS.find((p) => p.id === platform)?.label} Preview
                </span>
              </div>
              <h3 className="platform-name">{persona.displayName}</h3>
              <p className="mono-handle">@{persona.username}</p>
              <p className="platform-bio">{persona.platformBios[platform]}</p>

              <div className="trait-list">
                {persona.traits.slice(0, 3).map((t) => (
                  <span key={t} className="trait-pill">
                    {t}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="info-banner">
            <Info size={15} aria-hidden="true" />
            <span>
              Illustrative preview only — not affiliated with external platforms.
              Username availability is not verified.
            </span>
          </div>

          {/* Seed-based sharing */}
          <div className="share-box">
            <div className="control-label-row">
              <span className="control-label">REPRODUCIBLE SEED SHARE LINK</span>
            </div>
            <label className="toggle-row" style={{ marginBottom: 8 }}>
              <input
                type="checkbox"
                checked={includeCustomWordsInLink}
                onChange={(e) => setIncludeCustomWordsInLink(e.target.checked)}
              />
              <span>
                Include custom Word Alchemy words in URL (off by default for privacy)
              </span>
            </label>
            <div className="share-url-row">
              <input
                type="text"
                readOnly
                value={shareUrl}
                className="studio-input mono-input"
                aria-label="Shareable seed URL"
              />
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleCopyShareUrl}
              >
                {copiedLink ? <Check size={14} /> : <Link2 size={14} />}
                <span>{copiedLink ? 'Copied' : 'Copy Link'}</span>
              </button>
            </div>
          </div>
        </section>

        {/* RIGHT: Export Studio */}
        <section className="studio-panel export-controls-panel">
          <div className="panel-head">
            <span className="control-label">EXPORT ARTIFACT &amp; ASSETS</span>
            <label className="toggle-row">
              <input
                type="checkbox"
                checked={includeBranding}
                onChange={(e) => setIncludeBranding(e.target.checked)}
              />
              <span>Crafted by RHLIVERSE watermark</span>
            </label>
          </div>

          <div className="control-group">
            <label htmlFor="export-preset-select" className="control-label">
              CARD PRESET DIMENSIONS
            </label>
            <select
              id="export-preset-select"
              className="studio-select"
              value={preset}
              onChange={(e) => setPreset(e.target.value as ExportPreset)}
            >
              {PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div
            className="export-svg-preview"
            dangerouslySetInnerHTML={{ __html: cardSvg }}
            aria-label="Rendered SVG identity card preview"
          />

          <div className="export-buttons-grid">
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleDownloadCardPng}
            >
              <ImageIcon size={15} />
              <span>Download PNG Card</span>
            </button>

            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                downloadTextFile(
                  cardSvg,
                  `identiq-${slug}-${preset}.svg`,
                  'image/svg+xml',
                )
                store.showToast('Downloaded SVG Identity Artifact')
              }}
            >
              <FileCode2 size={15} />
              <span>Download SVG Artifact</span>
            </button>

            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleDownloadAvatarPng}
            >
              <Download size={15} />
              <span>Avatar PNG</span>
            </button>

            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                exportAvatarSvgFile(persona.avatar, `identiq-avatar-${slug}.svg`)
                store.showToast('Downloaded Avatar SVG')
              }}
            >
              <Download size={15} />
              <span>Avatar SVG</span>
            </button>

            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                downloadTextFile(
                  JSON.stringify({ persona, config }, null, 2),
                  `identiq-${slug}.json`,
                  'application/json',
                )
                store.showToast('Downloaded JSON configuration')
              }}
            >
              <FileJson size={15} />
              <span>JSON Persona</span>
            </button>

            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                downloadTextFile(
                  buildMarkdownProfileKit(persona, includeBranding),
                  `identiq-${slug}-kit.md`,
                  'text/markdown',
                )
                store.showToast('Downloaded Markdown Profile Kit')
              }}
            >
              <FileText size={15} />
              <span>Markdown Kit</span>
            </button>

            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                downloadTextFile(
                  buildPlainTextPersona(persona, includeBranding),
                  `identiq-${slug}.txt`,
                  'text/plain',
                )
                store.showToast('Downloaded Plain Text identity')
              }}
            >
              <Copy size={15} />
              <span>Plain Text (.txt)</span>
            </button>

            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                downloadTextFile(
                  buildPaletteExportData(persona),
                  `identiq-${slug}-palette.json`,
                  'application/json',
                )
                store.showToast('Downloaded Color Palette JSON')
              }}
            >
              <Palette size={15} />
              <span>Color Palette Data</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  )
}
