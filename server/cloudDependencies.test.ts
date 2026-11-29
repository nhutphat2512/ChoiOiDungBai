import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';

test('cloud deployment manifest contains every relative dependency, with exact Linux-compatible casing',()=>{
 const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
 const manifest=JSON.parse(fs.readFileSync(path.join(root,'CLOUD_UPLOAD_MANIFEST.json'),'utf8'));
 const pending=[manifest.entrypoint];const visited=new Set<string>();
 while(pending.length){const file=pending.pop()!;if(visited.has(file))continue;visited.add(file);
  let current=root;for(const part of file.split('/')){assert.ok(fs.readdirSync(current).includes(part),`Missing/wrong case: ${file}`);current=path.join(current,part);}
  if(!/\.tsx?$/.test(file))continue;
  const source=fs.readFileSync(current,'utf8');
  for(const match of source.matchAll(/(?:from\s*|import\s*)['"](\.[^'"\n]+)['"]/g))pending.push(path.posix.normalize(path.posix.join(path.posix.dirname(file),match[1])));
 }
 assert.deepEqual([...visited].sort(),[...manifest.runtimeFiles].sort(),'Update upload manifest when adding cloud dependencies');
});
