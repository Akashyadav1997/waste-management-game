// Vite inventories files in development and at build time. In particular, do not
// interpret a successful HTTP response from its SPA fallback as an audio asset.
// Existing recordings keep their original public URL; new generated recordings
// are picked up automatically without changing a voice or a catalogue entry.
const recordings = new Set(Object.keys(import.meta.glob('/public/audio/narration/**/*.mp3')));
export function hasNarrationRecording(language: string, id: string): boolean {
  return recordings.has(`/public/audio/narration/${language}/${id}.mp3`);
}
