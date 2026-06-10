import { mkdir, copyFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const src = path.join(root, 'src');
const dist = path.join(root, 'dist');

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });

await copyFile(path.join(src, 'editor-panel.js'), path.join(dist, 'editor-panel.js'));
await copyFile(path.join(src, 'editor-panel.css'), path.join(dist, 'editor-panel.css'));
