import { cleanPreferences } from './recommender.mjs';

export const stages = ['opening', 'transition', 'ending'];
export const curationProtocol = 'v1';
export const curationPath = '/curate-playlist';
const flows = ['steady', 'rise', 'settle'];

export function curationPositions(count) {
  return [1, Math.ceil(count / 2), count];
}

export function normalizeCurationInput(input) {
  if (typeof input?.mood !== 'string' || input.mood.length > 220 || !flows.includes(input.flow)
      || !Array.isArray(input.tracks) || input.tracks.length < 3 || input.tracks.length > 12) return null;
  const tracks = [];
  for (const track of input.tracks) {
    if (!track || typeof track !== 'object' || Array.isArray(track)) return null;
    const { moods, genres, scenes, energy } = cleanPreferences(track);
    tracks.push({ moods: moods.slice(0, 3), genres: genres.slice(0, 3), scenes: scenes.slice(0, 3), energy });
  }
  return { mood: input.mood.trim(), flow: input.flow, tracks };
}

export function draftCurationInput(draft, tracks) {
  return normalizeCurationInput({
    mood: draft.mood,
    flow: draft.flow,
    tracks: tracks.map(song => ({ moods: song.mood, genres: song.genre, scenes: song.scene, energy: song.energy }))
  });
}

export function normalizeCurationText(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const result = {};
  for (const stage of stages) {
    const text = typeof value[stage] === 'string' ? value[stage].trim() : '';
    if (text.length < 12 || text.length > 180) return null;
    result[stage] = text;
  }
  return result;
}
