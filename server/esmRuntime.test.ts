import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {transformSync} from 'esbuild';

test('emitted cloud backend starts in native Node ESM and JSON regression is detected without tsx', () => {
  const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  // Inside repository so bare production dependencies resolve as in a deployed function.
  const out=fs.mkdtempSync(path.join(root,'.esm-runtime-'));
  const run=(code:string)=>spawnSync(process.execPath,['--input-type=module','-e',code],{
    cwd:out, encoding:'utf8', timeout:30000,
    // Explicitly remove loader hooks: tsx can hide a missing JSON attribute.
    env:{...process.env,NODE_OPTIONS:'',MULTIPLAYER_ENABLED:'false',ANALYTICS_ENABLED:'false'},
  });
  try {
    fs.writeFileSync(path.join(out,'package.json'),'{"type":"module"}');
    const manifest=JSON.parse(fs.readFileSync(path.join(root,'CLOUD_UPLOAD_MANIFEST.json'),'utf8'));
    for(const file of manifest.runtimeFiles as string[]) {
      const source=fs.readFileSync(path.join(root,file),'utf8');
      const target=path.join(out,file.replace(/\.ts$/,'.js'));
      fs.mkdirSync(path.dirname(target),{recursive:true});
      fs.writeFileSync(target,file.endsWith('.ts')?transformSync(source,{loader:'ts',target:'node22',format:'esm',supported:{'import-attributes':true}}).code.replace(/(from\s*|import\s*)(['"])(\.[^'"\n]+)\.ts\2/g,'$1$2$3.js$2'):source);
    }
    const engine=path.join(out,'src/components/simulator/BaiChoiGameEngine.js');
    const emitted=fs.readFileSync(engine,'utf8');
    assert.match(emitted,/with\s*\{\s*type:\s*["']json["']\s*\}/);
    // Prove this harness reproduces the exact production failure on the old import.
    fs.writeFileSync(engine,emitted.replace(/with\s*\{\s*type:\s*["']json["']\s*\}/,''));
    const broken=run("await import('./api/index.js')");
    assert.notEqual(broken.status,0);
    assert.match(broken.stderr,/ERR_IMPORT_ATTRIBUTE_MISSING/);
    fs.writeFileSync(engine,emitted);
    const fixed=run(`
      import assert from 'node:assert/strict';
      const {default:handler}=await import('./api/index.js');
      assert.equal(typeof handler,'function');
      const {createCloudApp}=await import('./server/cloudApp.js');
      // In-memory storage only. No environment credentials or network to Supabase.
      const db={get:async()=>null,put:async()=>{},remove:async()=>{},compareAndSet:async()=>true};
      const server=createCloudApp(db).listen(0,'127.0.0.1');
      await new Promise(r=>server.listening?r():server.once('listening',r));
      try {
        const base='http://127.0.0.1:'+server.address().port;
        for(const endpoint of ['/api/health','/api/site-content','/api/site-operations']) {
          const response=await fetch(base+endpoint);
          assert.equal(response.status,200,endpoint);
          assert.ok(await response.json());
        }
      } finally { server.closeAllConnections(); await new Promise(r=>server.close(r)); }
      console.log('Native ESM backend: 3 endpoints PASS');
    `);
    assert.equal(fixed.status,0,fixed.stderr||fixed.error?.message);
    assert.match(fixed.stdout,/3 endpoints PASS/);
  } finally {fs.rmSync(out,{recursive:true,force:true});}
});
