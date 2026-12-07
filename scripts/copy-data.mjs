// Copia os dados gerados para public/data, de onde o site os carrega.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './lib.mjs';
const src = path.join(ROOT, 'data'), dst = path.join(ROOT, 'public', 'data');
fs.mkdirSync(path.join(dst, 'commanders'), { recursive: true });
fs.copyFileSync(path.join(src, 'commanders.json'), path.join(dst, 'commanders.json'));
for (const f of fs.readdirSync(path.join(src, 'commanders'))) fs.copyFileSync(path.join(src, 'commanders', f), path.join(dst, 'commanders', f));
console.log('Dados copiados para public/data');
