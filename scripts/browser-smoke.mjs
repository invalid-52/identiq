import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { loadEnv, preview } from 'vite'
import { verifyIdentityJourney } from './identity-journey.mjs'

const live = process.argv.includes('--live')
if (live) {
  const env = loadEnv('production', process.cwd(), 'GROQ_')
  for (const name of ['GROQ_API_KEY', 'GROQ_MODEL', 'GROQ_AVATAR_MODEL']) {
    if (env[name]) process.env[name] ??= env[name]
  }
}
const { default: productionApi } = await import('../api/identiq/[action].js')
const server = await preview({
  configFile: false,
  preview: { host: '127.0.0.1', port: 0 },
  plugins: [{
    name: 'production-api-test',
    configurePreviewServer(server) {
      server.middlewares.use(productionApi)
    },
  }],
})
let browser
try {
  browser = await chromium.launch({ channel: process.env.IDENTIQ_BROWSER_CHANNEL })
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.route('https://**', route => route.abort())
  await page.route('**/api/identiq/status', route => route.fulfill({ json: { configured: true } }))
  await page.route('**/api/identiq/refine', route => route.fulfill({ status: 503, body: 'Unavailable' }))
  const workspaces = [
    ['Discover', 'Identity is infinite. Create yours.'],
    ['Studio', 'Design your other self.'],
    ['Fusion Lab', 'Converge two worlds.'],
    ['Avatar Studio', 'Create your avatar.'],
    ['Vault', 'Your personal archive.'],
    ['Export', 'Preview and ship your identity.'],
  ]

  for (const width of [320, 390, 810, 1200]) {
    await page.setViewportSize({ width, height: 840 })
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`)
    for (const [workspace, heading] of workspaces) {
      const menu = page.getByRole('button', { name: 'Toggle navigation menu' })
      const mobile = await menu.isVisible()
      if (mobile) await menu.click()
      const nav = page.getByRole('navigation', { name: mobile ? 'Mobile navigation' : 'Primary workspaces' })
      await nav.getByRole('button', { name: workspace, exact: true }).click()
      await page.getByRole('heading', { name: heading, exact: true }).waitFor()
      assert.equal(await page.locator('footer .site-footer__rhliverse').innerText(), 'Crafted by RHLIVERSE')
      const clipped = await page.locator('main button, main input, main select, main textarea').evaluateAll(
        elements => elements.filter(element => element.offsetWidth && element.getBoundingClientRect().right > innerWidth + 1)
          .map(element => element.getAttribute('aria-label') || element.textContent.trim() || element.className)
      )
      assert.deepEqual(clipped, [], `${workspace} controls exceed ${width}px: ${clipped.join(', ')}`)
      if (workspace === 'Discover') assert.equal(await page.locator('.world-card').count(), 30)
      if (workspace === 'Studio' && width === 320) {
        await page.getByText('AI configured', { exact: true }).waitFor()
        await page.getByLabel('Creative brief').fill('A fictional cosmic archivist')
        await page.getByRole('button', { name: 'Explore AI direction' }).click()
        await page.getByText('LOCAL IDENTITY', { exact: true }).waitFor()
        assert.equal(await page.getByRole('button', { name: 'Apply suggestion' }).isDisabled(), true)
      }
      if (workspace === 'Export' && width === 320) {
        const downloading = page.waitForEvent('download')
        await page.getByRole('button', { name: 'JSON Persona' }).click()
        const download = await downloading
        const exported = JSON.parse(await readFile(await download.path(), 'utf8'))
        assert.ok(exported.persona.username)
        assert.equal(exported.persona.seed, exported.config.seed)
      }
    }
    console.log(`Verified six workspaces at ${width}px`)
  }
  await page.unroute('**/api/identiq/refine')
  await page.unroute('**/api/identiq/status')
  await verifyIdentityJourney(page, live)
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  await new Promise(resolve => server.httpServer.close(resolve))
}
