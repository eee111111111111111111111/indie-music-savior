import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/index.mjs';
import { curationPath, curationProtocol } from '../shared/curation.mjs';

const url = new URL(curationPath, 'https://indie-music-savior.a33024503.workers.dev');
const origin = `chrome-extension://${'a'.repeat(32)}`;
const sample = {
  mood: '下雨的夜晚想先安靜，再慢慢打起精神',
  flow: 'rise',
  tracks: ['low', 'medium', 'high'].map(energy => ({
    moods: ['dreamy'], genres: ['indie pop'], scenes: ['rainy'], energy, title: '應留在側欄的曲名'
  }))
};
const allow = { limit: async () => ({ success: true }) };
const env = {
  ENABLE_EXTENSION_CURATOR: 'true',
  AI_PROVIDER: 'groq',
  GROQ_API_KEY: 'test-key',
  CURATION_IP_LIMITER: allow,
  CURATION_GLOBAL_LIMITER: allow
};
const call = (input = sample, from = origin) => new Request(url, {
  method: 'POST',
  headers: { origin: from, 'Content-Type': 'application/json', 'X-Indie-Curation': curationProtocol },
  body: JSON.stringify(input)
});

test('cloud curation forwards ordered tags and returns three sections from Groq', async t => {
  const text = {
    opening: '先用低能量的夢幻情緒留空間，貼近想安靜的雨夜。',
    transition: '中段稍微提振能量，讓節奏從沉靜自然走向明亮。',
    ending: '最後的高能量呼應打起精神的期待，為這段曲序收尾。'
  };
  const provider = t.mock.method(globalThis, 'fetch', async (endpoint, options) => {
    assert.equal(endpoint, 'https://api.groq.com/openai/v1/responses');
    const request = JSON.parse(options.body);
    const input = JSON.parse(request.input[1].content);
    assert.equal(input.mood, sample.mood);
    assert.deepEqual(input.stagePositions, { opening: 1, transition: 2, ending: 3 });
    assert.deepEqual(input.tracks.map(({ energy }) => energy), ['low', 'medium', 'high']);
    assert.equal(input.tracks.some(track => 'title' in track), false);
    return Response.json({ output: [{ content: [{ type: 'output_text', text: JSON.stringify(text) }] }] });
  });
  const response = await worker.fetch(call(), env);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('access-control-allow-origin'), origin);
  assert.deepEqual(await response.json(), { ok: true, source: 'ai', provider: 'groq', text });
  assert.equal(provider.mock.callCount(), 1);
});

test('cloud curation declines disabled, unauthorized and rate-limited requests', async t => {
  const provider = t.mock.method(globalThis, 'fetch', async () => { throw Error('Unexpected call'); });
  assert.equal((await worker.fetch(new Request(url), env)).status, 405);
  assert.equal((await worker.fetch(call(sample, 'https://example.com'), env)).status, 403);
  assert.equal((await worker.fetch(call(), { ...env, GROQ_API_KEY: '' })).status, 503);
  assert.equal((await worker.fetch(call(), { ...env, ENABLE_EXTENSION_CURATOR: 'false' })).status, 503);
  const limited = await worker.fetch(call(), {
    ...env,
    CURATION_GLOBAL_LIMITER: { limit: async () => ({ success: false }) }
  });
  assert.equal(limited.status, 429);
  assert.equal(limited.headers.get('retry-after'), '60');
  assert.equal(provider.mock.callCount(), 0);
});
