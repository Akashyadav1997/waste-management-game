import { createHash } from 'node:crypto';
import { mkdir, readFile, rename, stat, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const languages = ['en', 'hi'];
const hash = (value) => createHash('sha256').update(value).digest('hex');
const json = async (path) => JSON.parse(await readFile(path, 'utf8'));

export function validateCatalogue(catalogue) {
  if (catalogue.schemaVersion !== 1 || catalogue.chapterId !== 'kitchen' || catalogue.modelId !== 'eleven_multilingual_v2') {
    throw new Error('Expected the Chapter 1 Multilingual v2 catalogue.');
  }
  const ids = new Set();
  for (const line of catalogue.dialogue) {
    if (!/^ch1\.[a-z0-9.-]+$/.test(line.id) || ids.has(line.id)) throw new Error('Invalid or duplicate dialogue ID.');
    ids.add(line.id);
    if (!['item', 'feedback', 'instruction'].includes(line.priority)) throw new Error(`Invalid narration priority: ${line.id}`);
    for (const language of languages) {
      if (typeof line[language] !== 'string' || !line[language].trim()) throw new Error(`Missing ${language} text: ${line.id}`);
    }
  }
  if (catalogue.sampleIds.length !== 5 || new Set(catalogue.sampleIds).size !== 5 || catalogue.sampleIds.some((id) => !ids.has(id))) {
    throw new Error('Exactly five distinct sample IDs must exist in the catalogue.');
  }
}

// Deliberately limited to the three local credentials; nothing is injected into Vite.
export function parseLocalEnvironment(text) {
  const values = {};
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const match = /^(ELEVENLABS_API_KEY|ELEVENLABS_VOICE_ID_EN|ELEVENLABS_VOICE_ID_HI)\s*=\s*(.*)$/.exec(line);
    if (!match) throw new Error('Unsupported entry in .env.narration.local. Use the provided example.');
    let value = match[2].trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
    else value = value.replace(/\s+#.*$/, '').trim();
    values[match[1]] = value;
  }
  return values;
}

export function selectDialogue(catalogue, { scope = 'samples', language = 'all', ids } = {}) {
  if (!['samples', 'chapter'].includes(scope) || !['all', ...languages].includes(language)) throw new Error('Use --scope samples|chapter and --language en|hi|all.');
  const allowed = scope === 'samples' ? catalogue.dialogue.filter((line) => catalogue.sampleIds.includes(line.id)) : catalogue.dialogue;
  if (ids && ids.some((id) => !allowed.some((line) => line.id === id))) throw new Error('Requested ID is not in the selected scope.');
  return (language === 'all' ? languages : [language]).flatMap((lang) => allowed.filter((line) => !ids || ids.includes(line.id)).map((line) => ({ line, language: lang })));
}

export function assertTextApproved(targets, approvals) {
  const missing = targets.filter(({ line, language }) => approvals.approvedDialogue?.[language]?.[line.id] !== line[language]);
  if (missing.length) throw new Error(`Text review required for ${missing.length} line(s). Copy only approved, exact text into narration/approvals.json. First: ${missing[0].language}/${missing[0].line.id}`);
}

async function nonempty(path) {
  try { return (await stat(path)).size > 0; } catch (error) { if (error.code === 'ENOENT') return false; throw error; }
}

async function atomicWrite(path, data) {
  await mkdir(dirname(path), { recursive: true });
  const temporary = `${path}.${process.pid}.tmp`;
  await writeFile(temporary, data);
  await rename(temporary, path);
}

// Includes the audio bytes and exact text: editing a sample invalidates its listening approval.
export async function sampleFingerprint(catalogue, language, outputDirectory) {
  const parts = [];
  for (const id of catalogue.sampleIds) {
    const line = catalogue.dialogue.find((entry) => entry.id === id);
    const file = resolve(outputDirectory, language, `${id}.mp3`);
    if (!await nonempty(file)) throw new Error(`Generate all five ${language} samples before reviewing them.`);
    parts.push([id, line[language], hash(await readFile(file))]);
  }
  return hash(JSON.stringify(parts));
}

export async function generate({ catalogue, approvals, targets, outputDirectory, scope, regenerate = false, dryRun = false, readEnvironment, fetchImpl = fetch, log = console.log }) {
  validateCatalogue(catalogue);
  const plan = [];
  for (const target of targets) {
    const path = resolve(outputDirectory, target.language, `${target.line.id}.mp3`);
    plan.push({ ...target, path, reuse: !regenerate && await nonempty(path) });
  }
  if (dryRun) {
    for (const { line, language, reuse } of plan) {
      const approved = approvals.approvedDialogue?.[language]?.[line.id] === line[language];
      log(`${reuse ? 'REUSE' : 'GENERATE'} ${language}/${line.id}.mp3 — ${approved ? 'text approved' : 'DRAFT: review required'}`);
    }
    log(`Dry run: ${plan.length} files. No credentials read, no requests made.`);
    return;
  }
  assertTextApproved(targets, approvals);
  if (scope === 'chapter') {
    for (const language of new Set(targets.map((target) => target.language))) {
      if (approvals.sampleReviews?.[language] !== await sampleFingerprint(catalogue, language, outputDirectory)) {
        throw new Error(`Listen to and approve the five ${language} samples before generating the chapter. Run --sample-review to get their fingerprint.`);
      }
    }
    if (regenerate && targets.some(({ line }) => catalogue.sampleIds.includes(line.id))) {
      throw new Error('Regenerate sample lines with --scope samples, review them again, then generate the chapter.');
    }
  }
  // Check all reused takes before making any paid requests.
  for (const entry of plan.filter((entry) => entry.reuse)) {
    try { entry.metadata = await json(`${entry.path}.json`); } catch (error) { if (error.code !== 'ENOENT') throw error; }
    if (entry.metadata && entry.metadata.textSha256 !== hash(entry.line[entry.language])) {
      throw new Error(`Existing audio has different text: ${entry.language}/${entry.line.id}. Use --regenerate explicitly after review.`);
    }
  }
  const pending = plan.filter((entry) => !entry.reuse);
  // Reusing all files needs no key or network access.
  const environment = pending.length ? await readEnvironment() : {};
  if (pending.length && !environment.ELEVENLABS_API_KEY) throw new Error('Add ELEVENLABS_API_KEY to the ignored .env.narration.local file.');
  for (const language of new Set(pending.map((target) => target.language))) {
    if (!/^[a-zA-Z0-9_-]+$/.test(environment[`ELEVENLABS_VOICE_ID_${language.toUpperCase()}`] ?? '')) throw new Error(`Set a valid ${language} voice ID in .env.narration.local.`);
  }
  if (scope === 'chapter') {
    for (const language of new Set(pending.map((target) => target.language))) {
      for (const id of catalogue.sampleIds) {
        let metadata;
        try { metadata = await json(resolve(outputDirectory, language, `${id}.mp3.json`)); } catch { throw new Error(`Missing sample metadata for ${language}/${id}; regenerate and review the samples.`); }
        if (metadata.voiceId !== environment[`ELEVENLABS_VOICE_ID_${language.toUpperCase()}`] || metadata.modelId !== catalogue.modelId || JSON.stringify(metadata.voiceSettings) !== JSON.stringify(catalogue.voiceSettings)) {
          throw new Error(`The ${language} voice or settings differ from the reviewed samples. Regenerate and review the samples first.`);
        }
      }
    }
  }
  for (const { line, language, path, reuse, metadata } of plan) {
    if (reuse) {
      log(`REUSE ${language}/${line.id}.mp3${metadata ? '' : ' (no generation metadata; review this recording)'}`);
      continue;
    }
    const voice = environment[`ELEVENLABS_VOICE_ID_${language.toUpperCase()}`];
    let response;
    try {
      response = await fetchImpl(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}?output_format=mp3_44100_128`, {
        method: 'POST',
        headers: { 'xi-api-key': environment.ELEVENLABS_API_KEY, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
        // Multilingual v2 detects language from text; language_code is unsupported by this model.
        body: JSON.stringify({ text: line[language], model_id: catalogue.modelId, voice_settings: catalogue.voiceSettings }),
        signal: AbortSignal.timeout(60_000),
      });
    } catch {
      throw new Error(`Request failed for ${language}/${line.id}. Existing files were kept. Check connectivity and rerun; there are no automatic paid retries.`);
    }
    // Never log raw provider errors, request headers, or credentials.
    if (!response.ok) throw new Error(`ElevenLabs returned HTTP ${response.status} for ${language}/${line.id}. Existing files were kept.`);
    if (!response.headers.get('content-type')?.toLowerCase().startsWith('audio/')) throw new Error(`Expected audio for ${language}/${line.id}; no file saved.`);
    let data;
    try { data = Buffer.from(await response.arrayBuffer()); } catch { throw new Error(`Audio download failed for ${language}/${line.id}; no file saved.`); }
    if (!data.length) throw new Error(`Empty audio for ${language}/${line.id}; no file saved.`);
    await atomicWrite(path, data);
    await atomicWrite(`${path}.json`, JSON.stringify({ dialogueId: line.id, language, textSha256: hash(line[language]), modelId: catalogue.modelId, voiceId: voice, voiceSettings: catalogue.voiceSettings, audioSha256: hash(data) }, null, 2) + '\n');
    log(`SAVED ${language}/${line.id}.mp3`);
  }
}

async function main() {
  const options = { scope: 'samples', language: 'all' };
  const args = process.argv.slice(2);
  for (let index = 0; index < args.length; index++) {
    const arg = args[index];
    if (arg === '--dry-run') options.dryRun = true;
    else if (arg === '--regenerate') options.regenerate = true;
    else if (arg === '--sample-review') options.sampleReview = true;
    else if (arg === '--scope' || arg === '--language' || arg === '--ids') {
      const value = args[++index];
      if (!value || value.startsWith('--')) throw new Error(`Missing value for ${arg}.`);
      options[arg.slice(2)] = arg === '--ids' ? value.split(',') : value;
    } else throw new Error(`Unknown argument. Use --scope samples|chapter, --language en|hi|all, --ids ID,ID, --dry-run, --regenerate or --sample-review.`);
  }
  const catalogue = await json(resolve(root, 'src/data/narration/chapter1.json'));
  validateCatalogue(catalogue);
  const approvals = await json(resolve(root, 'narration/approvals.json'));
  const targets = selectDialogue(catalogue, options);
  const outputDirectory = resolve(root, 'public/audio/narration');
  if (options.sampleReview) {
    for (const language of new Set(targets.map((target) => target.language))) console.log(`${language} sample review fingerprint: ${await sampleFingerprint(catalogue, language, outputDirectory)}`);
    return;
  }
  await generate({ ...options, catalogue, approvals, targets, outputDirectory, readEnvironment: async () => {
    let text;
    try { text = await readFile(resolve(root, '.env.narration.local'), 'utf8'); } catch { throw new Error('Create .env.narration.local from .env.narration.example and fill it in locally.'); }
    return parseLocalEnvironment(text);
  } });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => { console.error(error.message); process.exitCode = 1; });
}
