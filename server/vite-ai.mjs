import { loadEnv } from 'vite'
import { createAiHandler } from './ai.mjs'
export function identiqAI(){let handler;return {name:'identiq-local-ai',configResolved(config){const env=loadEnv(config.mode,config.root,'GROQ_');handler=createAiHandler({key:process.env.GROQ_API_KEY||env.GROQ_API_KEY,avatarModel:process.env.GROQ_AVATAR_MODEL||env.GROQ_AVATAR_MODEL||'openai/gpt-oss-120b',model:process.env.GROQ_MODEL||env.GROQ_MODEL||'openai/gpt-oss-20b'})},configureServer(server){server.middlewares.use(handler)},configurePreviewServer(server){server.middlewares.use(handler)}}}
