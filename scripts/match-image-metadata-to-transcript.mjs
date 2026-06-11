import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const args = new Map();
for (let i = 2; i < process.argv.length; i += 1) {
  const arg = process.argv[i];
  if (!arg.startsWith('--')) continue;
  const key = arg.slice(2);
  const value = process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[++i] : 'true';
  args.set(key, value);
}

const projectDir = args.get('project') ?? 'Videos/Dinocho_Aprende_a_Perder';
const configPath = path.join(projectDir, 'video.config.json');
const config = JSON.parse(await readFile(configPath, 'utf8'));
const metadataPath = path.join(projectDir, config.imageMetadata ?? '03_assets/image_scene_metadata.json');
const metadata = JSON.parse(await readFile(metadataPath, 'utf8'));

const intervalsPath = path.join(
  projectDir,
  args.get('intervals') ?? '01_documentos/audio_analysis_local/letra_por_intervalos.json'
);
const intervals = JSON.parse(await readFile(intervalsPath, 'utf8'));

const outputDir = path.join(projectDir, '01_documentos/sync_match');
await mkdir(outputDir, { recursive: true });

const stopwords = new Set([
  'a',
  'al',
  'algo',
  'ante',
  'con',
  'de',
  'del',
  'el',
  'ella',
  'en',
  'es',
  'esta',
  'este',
  'la',
  'las',
  'lo',
  'los',
  'me',
  'mi',
  'mis',
  'no',
  'para',
  'por',
  'que',
  'se',
  'si',
  'su',
  'sus',
  'te',
  'un',
  'una',
  'uno',
  'y'
]);

function normalizeText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^\p{Letter}\p{Number}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokensFor(value) {
  return normalizeText(value)
    .split(' ')
    .filter((token) => token.length > 2 && !stopwords.has(token));
}

function fieldText(asset) {
  return [
    asset.sceneDescription,
    asset.action,
    asset.visibleEmotion?.join(' '),
    asset.location,
    asset.props?.join(' '),
    asset.onScreenText,
    asset.audioKeywords?.join(' '),
    asset.narrativeMoment
  ]
    .filter(Boolean)
    .join(' ');
}

const preparedAssets = metadata.assets.map((asset) => {
  const allText = fieldText(asset);
  const tokens = tokensFor(allText);
  const weightedTokens = new Map();
  for (const token of tokens) weightedTokens.set(token, (weightedTokens.get(token) ?? 0) + 1);
  for (const keyword of asset.audioKeywords ?? []) {
    for (const token of tokensFor(keyword)) weightedTokens.set(token, (weightedTokens.get(token) ?? 0) + 2);
  }
  return {
    ...asset,
    normalizedText: normalizeText(allText),
    normalizedKeywords: (asset.audioKeywords ?? []).map(normalizeText).filter(Boolean),
    weightedTokens
  };
});

function scoreAsset(asset, interval) {
  const intervalText = normalizeText([interval.text, interval.context].filter(Boolean).join(' '));
  const intervalTokens = new Set(tokensFor(intervalText));
  let score = 0;
  const reasons = [];

  for (const token of intervalTokens) {
    const weight = asset.weightedTokens.get(token);
    if (!weight) continue;
    score += weight;
    if (reasons.length < 6) reasons.push(token);
  }

  for (const keyword of asset.normalizedKeywords) {
    if (keyword.length > 3 && intervalText.includes(keyword)) {
      score += 4;
      reasons.push(keyword);
    }
  }

  if (!intervalText && asset.audioKeywords?.some((keyword) => normalizeText(keyword) === 'musica')) {
    score += 3;
    reasons.push('intro musical');
  }

  return { score, reasons: [...new Set(reasons)].slice(0, 8) };
}

const matches = intervals.map((interval) => {
  const ranked = preparedAssets
    .map((asset) => {
      const result = scoreAsset(asset, interval);
      return {
        id: asset.id,
        path: asset.path,
        score: result.score,
        reasons: result.reasons,
        sceneDescription: asset.sceneDescription,
        narrativeMoment: asset.narrativeMoment
      };
    })
    .filter((match) => match.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  return {
    start: interval.start,
    end: interval.end,
    time: interval.time,
    transcript: interval.text,
    context: interval.context,
    matches: ranked
  };
});

const jsonPath = path.join(outputDir, 'image_transcript_matches.json');
await writeFile(jsonPath, JSON.stringify({
  project: projectDir,
  metadataPath,
  intervalsPath,
  generatedAt: new Date().toISOString(),
  matches
}, null, 2) + '\n', 'utf8');

const markdown = [
  '# Cruce imagen/transcripción',
  '',
  `Proyecto: \`${projectDir}\``,
  `Metadata: \`${metadataPath}\``,
  `Transcripción: \`${intervalsPath}\``,
  '',
  '| Tiempo | Audio/transcripción | Mejores imágenes | Motivos |',
  '| --- | --- | --- | --- |',
  ...matches.map((item) => {
    const text = (item.transcript || item.context || '[sin texto]').replace(/\s+/g, ' ').trim();
    const top = item.matches
      .slice(0, 3)
      .map((match) => `${match.id} (${match.score})`)
      .join('<br>');
    const reasons = item.matches[0]?.reasons.join(', ') || '';
    return `| ${item.time} | ${text} | ${top || 'Sin match'} | ${reasons} |`;
  })
].join('\n');

const mdPath = path.join(outputDir, 'image_transcript_matches.md');
await writeFile(mdPath, `${markdown}\n`, 'utf8');

console.log(JSON.stringify({
  project: projectDir,
  assets: metadata.assets.length,
  intervals: intervals.length,
  outputs: {
    json: jsonPath,
    markdown: mdPath
  }
}, null, 2));
