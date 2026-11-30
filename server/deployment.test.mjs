import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'

test('production function serves status, validates Vercel bodies, and isolates the key', async () => {
  process.env.GROQ_API_KEY = 'deployment-test-fixture'
  const { default: handler } = await import('../api/identiq/[action].js')
  const server = createServer(async (req, res) => {
    if (req.method === 'POST') {
      const chunks = []
      for await (const chunk of req) chunks.push(chunk)
      Object.defineProperty(req, 'body', { get: () => JSON.parse(Buffer.concat(chunks)) })
    }
    await handler(req, res)
  })
  server.listen(0, '127.0.0.1')
  try {
    await once(server, 'listening')
    const base = `http://127.0.0.1:${server.address().port}/api/identiq/`
    const status = await fetch(base + 'status')
    assert.equal(status.headers.get('cache-control'), 'no-store')
    assert.deepEqual(await status.json(), { configured: true, model: process.env.GROQ_MODEL || 'openai/gpt-oss-20b' })
    for (const [route, body, expected] of [
      ['avatar', '{', 400], ['avatar', '{"brief":"owl","customization":{"density":100}}', 400],
      ['refine', '{}', 400], ['refine', JSON.stringify({ brief: 'x'.repeat(8300) }), 413],
      ['unknown', '{}', 404],
    ]) {
      const result = await fetch(base + route, { method: 'POST', headers: { 'content-type': 'application/json' }, body })
      assert.equal(result.status, expected)
      assert.ok(!(await result.text()).includes(process.env.GROQ_API_KEY))
    }
  } finally {
    server.closeAllConnections()
    await new Promise(resolve => server.close(resolve))
  }
})
