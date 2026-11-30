import test from 'node:test'
import assert from 'node:assert/strict'
import {Readable} from 'node:stream'
import {createAiHandler,validateOutput} from './ai.mjs'
const example={displayName:'Astral Archive',bio:'Collecting starlight.',signature:'Orbit quietly.',tagline:'A little cosmic.',alternatives:['astral.archive','orbit_note']}
async function call(handler,{body={brief:'cosmic archive'},path='/api/identiq/refine',method='POST',origin}={}){const req=Readable.from([JSON.stringify(body)]);Object.assign(req,{url:path,method,headers:{host:'localhost:5173','content-type':'application/json',...(origin?{origin}:{})}});let code,data;await handler(req,{writeHead(n){code=n},end(s){data=JSON.parse(s)}});return {code,data}}
test('validates and strips extras',()=>{assert.deepEqual(validateOutput({...example,secret:'x'}),example);assert.throws(()=>validateOutput({bio:'x'}))})
test('missing key gracefully unavailable',async()=>{assert.equal((await call(createAiHandler())).code,503)})

test('provider success, privacy and cache',async()=>{let count=0;const h=createAiHandler({key:'test-key',fetcher:async(url,options)=>{count++;assert.equal(url,'https://api.groq.com/openai/v1/chat/completions');assert.equal(options.headers.Authorization,'Bearer test-key');return {ok:true,json:async()=>({choices:[{message:{content:JSON.stringify(example)}}]})}}});assert.deepEqual((await call(h)).data.result,example);assert.equal((await call(h)).data.cached,true);assert.equal(count,1);assert.equal((await call(h,{origin:'https://other.test'})).code,403);assert.equal((await call(h,{body:{brief:''}})).code,400)})
test('provider failure and malformed output',async()=>{assert.equal((await call(createAiHandler({key:'x',fetcher:async()=>({ok:false,status:429})}))).code,429);assert.equal((await call(createAiHandler({key:'x',fetcher:async()=>({ok:true,json:async()=>({})})}))).code,502)})
test('rate limit',async()=>{const h=createAiHandler({key:'x',limit:1,fetcher:async()=>({ok:true,json:async()=>({choices:[{message:{content:JSON.stringify(example)}}]})})});assert.equal((await call(h)).code,200);assert.equal((await call(h,{body:{brief:'another'}})).code,429)})

test('avatar requests validate geometry and request fresh provider artwork for the same brief', async () => {
  const path = '/api/identiq/avatar'
  const direction = {
    style: 'botanical', frame: 'circle', bgMode: 'transparent',
    primaryColor: '#008844', secondaryColor: '#aaee88', bgColor: '#112211',
    density: 7, gradientAngle: 90, initials: '',
    artwork: [{ d: 'M5 5 L9 9 Z', fill: 'primary' }, { d: 'M1 1 L2 8 Z', fill: '#abcdef' }],
  }
  const replies = [example, direction, direction, { ...direction, primaryColor: 'purple' }]
  const handler = createAiHandler({
    key: 'fixture',
    fetcher: async () => ({
      ok: true,
      json: async () => ({ choices: [{ message: { content: JSON.stringify(replies.shift()) } }] }),
    }),
  })
  assert.deepEqual((await call(handler)).data.result, example)
  assert.deepEqual((await call(handler, { path })).data.result, direction)
  assert.equal((await call(handler, { path })).data.cached, false)
  assert.equal((await call(handler, { path, body: { brief: 'another design' } })).code, 502)
  assert.equal((await call(createAiHandler(), { path })).code, 503)
})
