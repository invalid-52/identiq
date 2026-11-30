import { createAiHandler } from '../../server/ai.mjs'

export default createAiHandler({
  key: process.env.GROQ_API_KEY,
  model: process.env.GROQ_MODEL || undefined,
  avatarModel: process.env.GROQ_AVATAR_MODEL || undefined,
})
