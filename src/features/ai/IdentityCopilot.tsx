import { useEffect, useRef, useState } from 'react'
import { Sparkles, ArrowUpRight, RefreshCw } from 'lucide-react'
import type { IdentityStore } from '../../hooks/useIdentityStore'
import { normalizeWordList } from '../../engine/linguistic-rules/wordAlchemy'

type Suggestion = {displayName:string; bio:string; signature:string; tagline:string; alternatives:string[]}
const EXAMPLES = ['A cosmic archivist with a minimalist tone','A poetic designer inspired by rain and neon','A clean developer alias with orbital motifs']
const isSuggestion = (x: unknown): x is Suggestion => {
  if (!x || typeof x !== 'object') return false
  const v=x as Record<string,unknown>
  return ['displayName','bio','signature','tagline'].every(k=>typeof v[k]==='string' && (v[k] as string).length>0) && Array.isArray(v.alternatives) && v.alternatives.length>0 && v.alternatives.every(a=>typeof a==='string' && /^[a-zA-Z0-9][a-zA-Z0-9._-]{1,29}$/.test(a))
}
export function IdentityCopilot({store}:{store:IdentityStore}) {
  const [brief,setBrief]=useState('')
  const [status,setStatus]=useState<'checking'|'ready'|'offline'>('checking')
  const [model,setModel]=useState('')
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  const [suggestion,setSuggestion]=useState<Suggestion|null>(null)
  const [selected,setSelected]=useState('')
  const [source,setSource]=useState<'ai'|'local'>('local')
  const pending=useRef<AbortController|null>(null)
  const {persona,config,locks}=store
  useEffect(()=>{const c=new AbortController();fetch('/api/identiq/status',{signal:c.signal}).then(r=>r.ok?r.json():Promise.reject()).then(x=>{setStatus(x.configured?'ready':'offline');setModel(x.model||'')}).catch(()=>{if(!c.signal.aborted)setStatus('offline')});return()=>{c.abort();pending.current?.abort()}},[])
  const validHandle=(h:string)=>{
    const low=h.toLowerCase(), a=config.wordAlchemy
    const format=config.usernameFormat
    const validFormat=format==='dot'?/^[a-zA-Z0-9.]+$/:format==='underscore'?/^[a-zA-Z0-9_]+$/:format==='hyphen'?/^[a-zA-Z0-9-]+$/:/^[a-zA-Z0-9]+$/
    const max=config.usernameLength==='short'?14:config.usernameLength==='medium'?24:30
    return validFormat.test(h)&&h.length<=max&&(a.includeNumbers||!/[0-9]/.test(h))&&normalizeWordList(a.requiredWords).every(w=>low.includes(w))&&!normalizeWordList(a.excludedWords).some(w=>low.includes(w))&&(!a.prefix||low.startsWith(a.prefix.toLowerCase()))&&(!a.suffix||low.endsWith(a.suffix.toLowerCase()))
  }
  const local=()=>{setSuggestion({displayName:persona.displayName,bio:persona.bio,signature:persona.signature,tagline:persona.tagline,alternatives:[...new Set([persona.username,...persona.usernameAlternatives])]});setSelected(persona.username);setSource('local')}
  async function generate(){
    if(!brief.trim()||busy)return
    setBusy(true);setMessage('');setSuggestion(null)
    const controller=new AbortController();pending.current=controller
    try{
      if(status!=='ready')throw new Error('Groq is not configured')
      const r=await fetch('/api/identiq/refine',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({brief,aesthetic:persona.aestheticLabel,style:config.writingStyle,intent:config.intent,preferred:config.wordAlchemy.preferredWords.join(', ')}),signal:controller.signal})
      const data = await r.json().catch(() => null)
      if (!r.ok || !isSuggestion(data?.result)) {
        throw new Error(typeof data?.error === 'string' ? data.error : 'AI suggestions are unavailable')
      }
      setSuggestion(data.result);setSelected(data.result.alternatives.find(validHandle)||'');setSource('ai');setMessage(data.cached?'Retrieved a recent AI suggestion.':'AI suggestions ready. Review before applying.')
    }catch(e){if(!controller.signal.aborted){local();setMessage(`${e instanceof Error?e.message:'AI unavailable'}. Showing your local identity instead.`)}}finally{if(!controller.signal.aborted)setBusy(false);pending.current=null}
  }
  function apply(){if(!suggestion)return;const handles=suggestion.alternatives.filter(validHandle);store.updatePersona(prev=>{
    const next={...prev,displayName:locks.displayName?prev.displayName:suggestion.displayName,username:locks.username||!selected||!validHandle(selected)?prev.username:selected,usernameAlternatives:locks.username||!handles.length?prev.usernameAlternatives:handles,bio:locks.bio?prev.bio:suggestion.bio,extendedBio:locks.bio?prev.extendedBio:suggestion.bio,signature:locks.signature?prev.signature:suggestion.signature,tagline:suggestion.tagline};
    if(!locks.bio||!locks.signature){next.platformBios={instagram:`${next.bio}\n${next.signature}`.slice(0,150),discord:`${next.archetype} · ${next.signature}`.slice(0,190),github:next.bio.slice(0,160),x:`${next.bio} — ${next.signature}`.slice(0,160),portfolio:next.extendedBio,gaming:next.signature,creator:next.extendedBio}}return next
  });setMessage('Applied to your identity. Locked fields and username constraints were preserved. Undo is available.');setSuggestion(null)}
  return <section className="copilot-shell" aria-label="Identity Copilot">
    <div className="copilot-intro"><div className="copilot-icon"><Sparkles size={25}/></div><div><p className="section-eyebrow">IDENTIQ / INTELLIGENCE LAYER</p><h2>Give imagination a voice.</h2><p>Describe a creative direction, then refine your identity with optional Groq intelligence.</p></div><span className="copilot-status" data-ready={status==='ready'}>{status==='ready'?'AI configured':status==='checking'?'Checking engine':'Local mode'}</span></div>
    <div className="copilot-input"><label htmlFor="creative-brief">Creative brief</label><textarea id="creative-brief" value={brief} onChange={e=>setBrief(e.target.value)} maxLength={800} rows={3} placeholder="A poetic digital artist with a cosmic aesthetic, quiet confidence, and a memorable alias…"/><div className="copilot-examples">{EXAMPLES.map(t=><button type="button" key={t} onClick={()=>setBrief(t)} disabled={busy}>{t}</button>)}</div><div className="copilot-actions"><p>Optional AI sends this brief and selected style settings to Groq. Avoid personal details. {model&&`Model: ${model}.`}</p><button type="button" className="btn btn-primary" onClick={generate} disabled={busy||!brief.trim()}>{busy?<RefreshCw className="copilot-spin" size={16}/>:<Sparkles size={16}/>} {busy?'Creating…':'Explore AI direction'}</button></div></div>
    {message&&<p role="status" className="copilot-message">{message}</p>}
    {suggestion&&<div className="copilot-result"><div><p className="section-eyebrow">{source==='ai'?'AI SUGGESTION':'LOCAL IDENTITY'}</p><h3>{suggestion.displayName}</h3><p>{suggestion.bio}</p><p>{suggestion.signature} · {suggestion.tagline}</p></div><div className="copilot-handles"><p>Username alternatives</p>{suggestion.alternatives.map(h=><button type="button" key={h} aria-pressed={selected===h} disabled={!validHandle(h)||locks.username} onClick={()=>setSelected(h)}> @{h}</button>)}{!suggestion.alternatives.some(validHandle)&&<p>No AI handles satisfy current settings; existing handle will be kept.</p>}</div><button className="btn btn-secondary" type="button" onClick={apply} disabled={source==='local'}>Apply suggestion <ArrowUpRight size={16}/></button></div>}
  </section>
}
