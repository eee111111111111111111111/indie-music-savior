import { setTimeout as wait } from 'node:timers/promises';
import { curationPath, curationProtocol, normalizeCurationText } from '../shared/curation.mjs';

const url = new URL(curationPath, process.env.WORKER_URL);
let status;
for (let attempt = 0; attempt < 6; attempt++) {
  const response = await fetch(url, { signal: AbortSignal.timeout(8000), cache: 'no-store' });
  status = response.status;
  await response.body?.cancel();
  // The previous Worker responds 404. The curation route expects POST and responds 405 to GET.
  if (status === 405) break;
  if (attempt < 5) await wait(3000);
}
if (status !== 405) throw new Error(`Cloud curation route was not detected (HTTP ${status}).`);

const response = await fetch(url, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'X-Indie-Curation': curationProtocol },
  body: JSON.stringify({
    mood: '雨夜想先靜一下，再慢慢打起精神',
    flow: 'rise',
    tracks: ['low', 'medium', 'high'].map(energy => ({
      moods: ['dreamy'],
      genres: ['indie pop'],
      scenes: ['rainy'],
      energy
    }))
  }),
  signal: AbortSignal.timeout(30_000)
});
if (!response.ok) {
  const hint = response.status === 503 ? ' Confirm GROQ_API_KEY exists in the Cloudflare Worker secrets.' : '';
  throw new Error(`Cloud AI curation returned HTTP ${response.status}.${hint}`);
}
const data = await response.json();
if (data.ok !== true || data.source !== 'ai' || data.provider !== 'groq' || !normalizeCurationText(data.text)) {
  throw new Error('Cloud AI curation did not return the three expected Groq stages.');
}
console.log('Cloud AI curation passed: Groq returned opening, transition, and ending.');
