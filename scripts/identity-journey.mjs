import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'

export async function verifyIdentityJourney(page, live) {
  const nav = page.getByRole('navigation', { name: 'Primary workspaces' })
  const button = name => page.getByRole('button', { name, exact: true })
  const navigate = name => nav.getByRole('button', { name, exact: true }).click()
  async function download(name) {
    const pending = page.waitForEvent('download')
    await button(name).click()
    return readFile(await (await pending).path())
  }
  if (!live) {
    const fulfill = result => route => route.fulfill({ json: { result } })
    await page.route('**/api/identiq/status', route => route.fulfill({ json: { configured: true } }))
    await page.route('**/api/identiq/refine', fulfill({
      displayName: 'Fern Archive', bio: 'Collecting quiet greens.', signature: 'Rooted.', tagline: 'Leaf by leaf.',
      alternatives: ['fernarchive', 'quietfern', 'fernstudio'],
    }))
    await page.route('**/api/identiq/avatar', fulfill({
      style: 'botanical', frame: 'circle', bgMode: 'transparent', primaryColor: '#228855',
      secondaryColor: '#99cc88', bgColor: '#122233', density: 8, gradientAngle: 90, initials: '',
      artwork: [{ d: 'M60 80 L160 105 L260 80 L235 210 L160 265 L85 210 Z', fill: 'primary' },
        { d: 'M95 180 Q160 225 225 180 L160 250 Z', fill: 'secondary' }],
    }))
  }

  await navigate('Fusion Lab')
  await button('65/35 Zen Atrium').click()
  await button('Send to Studio').click()
  await page.getByRole('img', { name: /Generative Identity DNA/ }).first().waitFor()
  const word = page.getByLabel(/Add preferred word for Word Alchemy/)
  await word.fill('fern')
  await word.press('Enter')
  await button('Generate identity').click()
  await page.getByText('AI configured', { exact: true }).waitFor()
  await page.getByLabel('Creative brief').fill('Create a quiet fictional botanical illustrator alias.')
  await button('Explore AI direction').click()
  const suggestion = page.locator('.copilot-result h3')
  await suggestion.waitFor()
  await page.getByText('AI SUGGESTION', { exact: true }).waitFor()
  const displayName = await suggestion.innerText()
  await button('Apply suggestion').click()
  assert.equal(await page.getByLabel('Display name', { exact: true }).inputValue(), displayName)

  await navigate('Avatar Studio')
  const brief = page.getByLabel('Describe your avatar')
  await page.locator('#av-frame').selectOption('circle')
  await page.locator('#av-bg-mode').selectOption('transparent')
  await page.getByLabel('Primary', { exact: true }).fill('#228855')
  const prompt = 'Draw a friendly green fox face with big pointed ears, a cream muzzle, dark eyes, and gold headphones. No initials.'
  await brief.fill(prompt)
  await button('Generate avatar').click()
  await page.getByText(/Groq avatar ready/).waitFor({ timeout: 65000 })
  const layers = await page.locator('.avatar-canvas-well [data-avatar-layer]').evaluateAll(
    paths => paths.map(path => path.getAttribute('d'))
  )
  assert.ok(layers.length >= 2)
  assert.equal(await page.locator('#av-frame').inputValue(), 'circle')
  assert.equal(await page.locator('#av-bg-mode').inputValue(), 'transparent')
  assert.equal((await page.getByLabel('Primary', { exact: true }).inputValue()).toLowerCase(), '#228855')
  const svg = await download('Export SVG')
  assert.match(svg.toString(), /#228855/i)
  for (const path of layers) assert.ok(svg.toString().includes(path))
  const png = await download('Export PNG (Transparent)')
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
  if (live && process.env.IDENTIQ_SAMPLE_PNG) await writeFile(process.env.IDENTIQ_SAMPLE_PNG, png)
  await button('Apply to Persona').click()
  await navigate('Studio')
  await button('Save to vault').click()
  await nav.getByRole('button', { name: /^Vault/ }).click()
  await page.reload()
  await button('Load').click()
  await navigate('Export')
  const { persona } = JSON.parse(await download('JSON Persona'))
  assert.equal(persona.displayName, displayName)
  assert.deepEqual(persona.avatar.artwork.map(layer => layer.d), layers)
  assert.equal(persona.avatar.primaryColor.toLowerCase(), '#228855')
  assert.equal(persona.fusionRatio, 65)
  assert.ok(persona.secondaryAestheticId)

  await navigate('Avatar Studio')
  await page.route('**/api/identiq/avatar', route => route.fulfill({ status: 503, body: 'Unavailable' }))
  await brief.fill('A pixel emblem with a diamond frame')
  await button('Generate avatar').click()
  await page.getByText(/local avatar draft is ready/).waitFor()
  assert.equal(await button('Pixel Matrix').getAttribute('aria-pressed'), 'true')
  assert.equal(await page.locator('#av-frame').inputValue(), 'diamond')
  console.log(`Verified fusion, Word Alchemy, DNA, ${live ? 'live Groq' : 'fixture'} Copilot and avatar generation, PNG/SVG, vault reload, JSON export and offline avatar fallback`)
}
