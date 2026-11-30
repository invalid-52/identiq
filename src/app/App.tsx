import { lazy, Suspense } from 'react'
import { LazyMotion, MotionConfig, domAnimation, m } from 'motion/react'
import { useIdentityStore } from '../hooks/useIdentityStore'
import { Navbar } from '../components/layout/Navbar'
import { Footer } from '../components/layout/Footer'
import { Toast } from '../components/ui/Toast'
import { IdentiqMark } from '../components/branding/IdentiqMark'
import { DiscoverView } from '../features/discovery/DiscoverView'

const StudioView = lazy(() =>
  import('../features/identity-studio/StudioView').then((m) => ({
    default: m.StudioView,
  })),
)
const FusionLabView = lazy(() =>
  import('../features/fusion-lab/FusionLabView').then((m) => ({
    default: m.FusionLabView,
  })),
)
const AvatarStudioView = lazy(() =>
  import('../features/avatar-studio/AvatarStudioView').then((m) => ({
    default: m.AvatarStudioView,
  })),
)
const VaultView = lazy(() =>
  import('../features/identity-vault/VaultView').then((m) => ({
    default: m.VaultView,
  })),
)
const ExportStudioView = lazy(() =>
  import('../features/export-studio/ExportStudioView').then((m) => ({
    default: m.ExportStudioView,
  })),
)

function WorkspaceFallback() {
  return (
    <div className="workspace-loading" role="status" aria-label="Loading workspace">
      <IdentiqMark size={38} animate />
      <span>Preparing workspace...</span>
    </div>
  )
}

export function App() {
  const store = useIdentityStore()

  const renderWorkspace = () => {
    switch (store.workspace) {
      case 'studio':
        return <StudioView store={store} />
      case 'fusion':
        return <FusionLabView store={store} />
      case 'avatar':
        return <AvatarStudioView store={store} />
      case 'vault':
        return <VaultView store={store} />
      case 'export':
        return <ExportStudioView store={store} />
      case 'discover':
      default:
        return <DiscoverView store={store} />
    }
  }

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion={store.reducedMotion ? 'always' : 'user'}>
        <div className="app-shell">
          <div className="ambient-backdrop" aria-hidden="true">
            <div className="ambient-glow ambient-glow--1" />
            <div className="ambient-glow ambient-glow--2" />
            <div className="ambient-grain" />
          </div>

          <a href="#main-content" className="skip-link">
            Skip to main content
          </a>

          <Navbar
            workspace={store.workspace}
            onNavigate={store.navigate}
            appearance={store.appearance}
            onToggleAppearance={() =>
              store.setAppearance((a) => (a === 'dark' ? 'light' : 'dark'))
            }
            reducedMotion={store.reducedMotion}
            onToggleReducedMotion={() => store.setReducedMotion((r) => !r)}
            vaultCount={store.vault.entries.length}
          />

          <main id="main-content" className="main-container">
            <Suspense fallback={<WorkspaceFallback />}>
              <m.div
                key={store.workspace}
                initial={store.reducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: store.reducedMotion ? 0 : 0.24, ease: 'easeOut' }}
              >
                {renderWorkspace()}
              </m.div>
            </Suspense>
          </main>

          <Footer onNavigate={store.navigate} />
          <Toast message={store.toast} announcement={store.announcement} />
        </div>
      </MotionConfig>
    </LazyMotion>
  )
}

export default App
