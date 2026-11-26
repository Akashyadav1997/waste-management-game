import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { assertTextApproved, generate, parseLocalEnvironment, sampleFingerprint, selectDialogue, validateCatalogue } from './generate-narration.mjs';

const catalogue = JSON.parse(await readFile(new URL('../src/data/narration/chapter1.json', import.meta.url), 'utf8'));
const approved = { approvedDialogue: Object.fromEntries(['en', 'hi'].map((lang) => [lang, Object.fromEntries(catalogue.dialogue.map((line) => [line.id, line[lang]]))])), sampleReviews: {} };
const credentials = { ELEVENLABS_API_KEY: 'test-secret-not-a-real-key', ELEVENLABS_VOICE_ID_EN: 'test-en', ELEVENLABS_VOICE_ID_HI: 'test-hi' };
const audioResponse = () => new Response(new Uint8Array([73, 68, 51, 1, 2, 3]), { headers: { 'content-type': 'audio/mpeg' } });
const fixture = async (t) => {
  const outputDirectory = await mkdtemp(join(tmpdir(), 'narration-test-'));
  t.after(() => rm(outputDirectory, { recursive: true, force: true }));
  return { catalogue, approvals: approved, outputDirectory, scope: 'samples', targets: selectDialogue(catalogue, { language: 'en' }), readEnvironment: async () => credentials, log: () => {} };
};

test('selects exactly five samples per language and validates IDs', () => {
  validateCatalogue(catalogue);
  assert.equal(selectDialogue(catalogue).length, 10);
  assert.throws(() => selectDialogue(catalogue, { ids: ['../escape'] }));
  assert.throws(() => validateCatalogue({ ...catalogue, sampleIds: [] }));
});
test('text changes revoke approval', () => {
  const targets = selectDialogue(catalogue);
  assertTextApproved(targets, approved);
  assert.throws(() => assertTextApproved([{ ...targets[0], line: { ...targets[0].line, en: 'Changed.' } }], approved), /review required/);
});
test('dry run needs no credentials and draft generation makes no requests', async (t) => {
  const f = await fixture(t);
  const fail = () => { throw new Error('Must not run'); };
  await generate({ ...f, approvals: {}, dryRun: true, readEnvironment: fail, fetchImpl: fail });
  await assert.rejects(generate({ ...f, approvals: {}, readEnvironment: fail, fetchImpl: fail }), /Text review required/);
});
test('generates Multilingual v2 files, reuses existing files without a key, regenerates only explicitly', async (t) => {
  const f = await fixture(t);
  let calls = 0;
  const logs = [];
  const fetchImpl = async (url, options) => {
    calls++;
    assert.match(url, /api.elevenlabs.io\/v1\/text-to-speech\/test-en/);
    assert.equal(options.headers['xi-api-key'], credentials.ELEVENLABS_API_KEY);
    const body = JSON.parse(options.body);
    assert.equal(body.model_id, 'eleven_multilingual_v2');
    assert.equal(body.language_code, undefined);
    return audioResponse();
  };
  await generate({ ...f, fetchImpl, log: (entry) => logs.push(entry) });
  assert.equal(calls, 5);
  await generate({ ...f, fetchImpl, readEnvironment: () => { throw new Error('Should reuse'); } });
  assert.equal(calls, 5);
  await generate({ ...f, targets: f.targets.slice(0, 1), regenerate: true, fetchImpl });
  assert.equal(calls, 6);
  assert.ok(!logs.join('\n').includes(credentials.ELEVENLABS_API_KEY));
  const metadata = await readFile(join(f.outputDirectory, 'en', `${f.targets[0].line.id}.mp3.json`), 'utf8');
  assert.ok(!metadata.includes(credentials.ELEVENLABS_API_KEY));
});
test('full chapter requires sample audio approval and changed samples invalidate it', async (t) => {
  const f = await fixture(t);
  const targets = selectDialogue(catalogue, { scope: 'chapter', language: 'en' });
  await assert.rejects(generate({ ...f, scope: 'chapter', targets }), /Generate all five/);
  await generate({ ...f, fetchImpl: async () => audioResponse() });
  await assert.rejects(generate({ ...f, scope: 'chapter', targets }), /Listen to and approve/);
  const fingerprint = await sampleFingerprint(catalogue, 'en', f.outputDirectory);
  const approvals = { ...approved, sampleReviews: { en: fingerprint } };
  let calls = 0;
  await generate({ ...f, approvals, scope: 'chapter', targets, fetchImpl: async () => { calls++; return audioResponse(); } });
  assert.equal(calls, catalogue.dialogue.length - 5);
  await writeFile(join(f.outputDirectory, 'en', `${catalogue.sampleIds[0]}.mp3`), 'different audio');
  await assert.rejects(generate({ ...f, approvals, scope: 'chapter', targets }), /Listen to and approve/);
});
test('provider errors never expose response bodies or destroy existing audio', async (t) => {
  const f = await fixture(t);
  await mkdir(join(f.outputDirectory, 'en'), { recursive: true });
  const target = f.targets[0];
  const path = join(f.outputDirectory, 'en', `${target.line.id}.mp3`);
  await writeFile(path, 'existing-audio');
  await assert.rejects(generate({ ...f, targets: [target], regenerate: true, fetchImpl: async () => new Response(credentials.ELEVENLABS_API_KEY, { status: 401 }) }), (error) => {
    assert.match(error.message, /HTTP 401/);
    assert.ok(!error.message.includes(credentials.ELEVENLABS_API_KEY));
    return true;
  });
  assert.equal(await readFile(path, 'utf8'), 'existing-audio');
});
test('reads local variables without evaluating shell expressions or accepting frontend prefixes', () => {
  assert.equal(parseLocalEnvironment('ELEVENLABS_API_KEY="literal-$(example)"').ELEVENLABS_API_KEY, 'literal-$(example)');
  assert.throws(() => parseLocalEnvironment('VITE_ELEVENLABS_API_KEY=secret'), /Unsupported entry/);
});


test('changed approved text cannot silently reuse an older recording', async (t) => {
  const f = await fixture(t);
  const target = f.targets[0];
  await generate({ ...f, targets: [target], fetchImpl: async () => audioResponse() });
  const changed = { ...target, line: { ...target.line, en: 'A new approved script.' } };
  const approvals = { ...approved, approvedDialogue: { ...approved.approvedDialogue, en: { ...approved.approvedDialogue.en, [target.line.id]: changed.line.en } } };
  await assert.rejects(generate({ ...f, approvals, targets: [changed], readEnvironment: () => { throw new Error('Must fail before reading credentials'); } }), /different text/);
});

test('a new voice cannot be used for the full chapter without reviewing new samples', async (t) => {
  const f = await fixture(t);
  await generate({ ...f, fetchImpl: async () => audioResponse() });
  const approvals = { ...approved, sampleReviews: { en: await sampleFingerprint(catalogue, 'en', f.outputDirectory) } };
  await assert.rejects(generate({ ...f, approvals, scope: 'chapter', targets: selectDialogue(catalogue, { scope: 'chapter', language: 'en' }), readEnvironment: async () => ({ ...credentials, ELEVENLABS_VOICE_ID_EN: 'different-voice' }), fetchImpl: () => { throw new Error('No paid request before sample review'); } }), /differ from the reviewed samples/);
});
