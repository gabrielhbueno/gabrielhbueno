import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { marked } from 'marked';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = (path) => readFile(resolve(root, path), 'utf8');
const escapeCell = (text) => String(text).replaceAll('|', '\\|').replaceAll('\n', ' ');
const types = { '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };

async function imageData(path) {
  if (!path.startsWith('assets/') || path.includes('..')) throw new Error(`Invalid asset: ${path}`);
  const type = types[extname(path)];
  if (!type) throw new Error(`Unsupported image: ${path}`);
  return `data:${type};base64,${(await readFile(resolve(root, path))).toString('base64')}`;
}

const music = JSON.parse(await read('content/music.json'));
const seen = new Set();
for (const track of music) {
  if (!track.title || !track.artists || new URL(track.url).protocol !== 'https:') {
    throw new Error('Every track needs a title, artist and HTTPS link');
  }
  if (seen.has(track.url)) throw new Error(`Duplicate track: ${track.url}`);
  seen.add(track.url);
}
const rows = music.map((track, index) =>
  `| ${String(index + 1).padStart(2, '0')} | **[${escapeCell(track.title)}](${track.url})** | ${escapeCell(track.artists)} |`
);
const musicTable = ['| Track | Faixa / ouvir | Artistas |', '| :---: | :--- | :--- |', ...rows].join('\n');
const readme = (await read('templates/readme.md')).replace('{{MUSIC}}', musicTable);
if (/\{\{\w+\}\}/.test(readme)) throw new Error('Unresolved README placeholder');
await writeFile(resolve(root, 'README.md'), readme);

let content = marked.parse(readme);
for (const path of new Set([...content.matchAll(/src="(assets\/[^"]+)"/g)].map(match => match[1]))) {
  content = content.replaceAll(`src="${path}"`, `src="${await imageData(path)}"`);
}
const fragment = (await read('templates/preview.html'))
  .replace('{{AVATAR}}', await imageData('assets/pfp-villain.webp'))
  .replace('{{CONTENT}}', content);
if (/\{\{\w+\}\}/.test(fragment)) throw new Error('Unresolved preview placeholder');
if (Buffer.byteLength(fragment) > 1_000_000) throw new Error('Preview exceeds size budget');
const html = `<!doctype html>\n<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Gabriel · VILLAIN</title><style>:root{color-scheme:light dark}body{margin:0;background:light-dark(#fff,#0d1117)}#kda-preview{max-width:1200px;margin:auto}.preview-controls{padding:16px 24px}</style></head><body>${fragment}</body></html>`;
await mkdir(resolve(root, 'dist'), { recursive: true });
await writeFile(resolve(root, 'dist/perfil-villain.fragment.html'), fragment);
await writeFile(resolve(root, 'dist/perfil-villain.html'), html);
console.log(`Built profile with ${music.length} tracks and embedded preview assets.`);
