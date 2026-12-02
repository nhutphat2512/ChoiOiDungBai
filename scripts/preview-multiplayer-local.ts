import {installAccountAuth} from '../server/adminAccounts.ts';
import {installWebsiteUpdates} from '../server/websiteUpdates.ts';
import {roleGrants} from '../src/utils/permissions.ts';
/** Isolated QA server: localhost only, temporary documents, read-only source media.
 * No dotenv/CloudStore, no Supabase credentials or production writes. Optional local SFU only.
 * node --import tsx scripts/preview-multiplayer-local.ts
 */
import express from "express";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import { installMultiplayer } from "../server/multiplayer.ts";
import { jsonDocuments } from "../server/jsonDocuments.ts";
import { installExperienceApi } from "../server/experienceApi.ts";
import { defaultOperations } from "../server/siteOperations.ts";
if (process.env.LIVEKIT_URL && !/^ws:\/\/(127\.0\.0\.1|localhost):\d+$/.test(process.env.LIVEKIT_URL))
  throw Error("QA accepts a localhost LiveKit URL only; do not use production credentials.");
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const resources = JSON.parse(
  fs.readFileSync(path.join(root, "data/game/resources.json"), "utf8"),
);
const directory = fs.mkdtempSync(path.join(os.tmpdir(), "choioi-local-room-"));
const db = jsonDocuments(directory, () => resources),
  app = express();
app.use(express.json({ limit: "1mb" }));
installMultiplayer(app, db, {
  enabled: true,
  secure: false,
  accessSecret:crypto.randomBytes(32).toString("hex"),
  adminAuth:(q:any,_r,n)=>{q.admin={id:"local-qa-admin",username:"QA local",role:"super_admin",grants:roleGrants.super_admin};n();},
});
// Synthetic QA account exists only in this temporary localhost store; never Production.
const qaPassword=crypto.randomBytes(20).toString('hex'),qaSalt=crypto.randomBytes(16).toString('hex');
await db.put('credentials',{username:'qa-updates-admin',salt:qaSalt,hash:crypto.scryptSync(qaPassword,qaSalt,64).toString('hex')});
fs.writeFileSync(path.join(directory,'QA_LOGIN.json'),JSON.stringify({username:'qa-updates-admin',password:qaPassword}),{mode:0o600});
const qaAccounts=installAccountAuth(app,db,{secure:false});
installWebsiteUpdates(app,db,qaAccounts.requireAdmin);
installExperienceApi(
  app,
  db,
  (q:any, _r, next) => {q.admin={id:"local-qa-admin",role:"super_admin",grants:roleGrants.super_admin};next();},
  { analyticsEnabled: true, privacyReviewed:true, salt:"local-test-only-not-a-production-key-20261130", cleanup:db.cleanup },
);
app.get("/api/health", (_q, r) =>
  r.json({
    success: true,
    environment: "isolated-local-qa",
    storage: "temporary-json-documents",
  }),
);
app.get("/api/site-operations", (_q, r) => r.json(defaultOperations));
app.get("/api/site-content", (_q, r) => r.json({ success: true, data: null }));
app.get("/api/posts", (_q, r) => r.json({ success: true, data: [], count: 0 }));
app.get("/api/sync/status", (_q, r) => r.json({ enabled: false }));
app.get("/api/game-resources/public/:mode", (q, r) =>
  r.json(
    resources.filter(
      (x: any) =>
        x.mode === q.params.mode &&
        x.status === "published" &&
        (x.kind !== "chant" ||
          [x.cardId, x.audioId].every((id) =>
            resources.some((y: any) => y.id === id && y.status === "published"),
          )),
    ),
  ),
);
app.get("/api/game-resources/files/:id", (q, r) => {
  const item = resources.find(
    (x: any) => x.id === q.params.id && x.status === "published" && x.file,
  );
  if (!item) return void r.sendStatus(404);
  r.sendFile(
    path.join(root, "data/game/files", path.basename(item.file.storedName)),
  );
});
// QA-only capture sink: actual WebGL pixels, local directory outside source, no production access.
const captureDir=path.join(root,'..','CHOIOI_VISUAL_QA_20261130');
app.post('/api/qa/capture/:name',express.raw({type:'image/png',limit:'25mb'}),(q,r)=>{if(!/^QA_(hoi_an|binh_dinh)_[A-Za-z0-9_-]+\.png$/.test(String(q.params.name))||!Buffer.isBuffer(q.body))return void r.sendStatus(400);fs.mkdirSync(captureDir,{recursive:true});fs.writeFileSync(path.join(captureDir,String(q.params.name)),q.body);r.json({saved:String(q.params.name)});});
// QA-only media measurements; bounded RAM, no cookies/secrets recorded or production writes.
const frameObservations:unknown[]=[];
app.post("/api/qa/frame-observation",(q,r)=>{if(frameObservations.length>=128)frameObservations.shift();frameObservations.push(q.body);r.json({ok:true});});
app.get("/api/qa/frame-observations",(_q,r)=>r.json(frameObservations));
const audioObservations:unknown[]=[];
app.post("/api/qa/audio-observation",(q,r)=>{const p=q.body;if(typeof p?.origin==="string"&&typeof p?.room==="string"&&[p.start,p.mediaTime,p.duration].every(Number.isFinite)){audioObservations.push({origin:p.origin,room:p.room,start:p.start,mediaTime:p.mediaTime,duration:p.duration});if(audioObservations.length>128)audioObservations.shift();}r.json({ok:true});});
app.get("/api/qa/audio-observations",(_q,r)=>r.json(audioObservations));
// Local-only five-listener regression relay: independent real HTTP cookies, never production.
const qaFive=new Map<number,{cookie:string;room:string}>();
app.post('/api/qa/five/start',async(q,r,next)=>{try{
 const count=q.body.count===2?2:q.body.count===9?9:5;const base='http://127.0.0.1:4182';const codes=await(await fetch(base+'/api/admin/multiplayer-access',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({count,note:'Listeners local QA'})})).json() as any;
 const {defaultAvatar}=await import('../src/multiplayer/protocol.ts');let room='';const views=[];
 for(let i=0;i<count;i++){const access=await fetch(base+'/api/multiplayer/access',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({code:codes.created[i].code})});let cookie=access.headers.get('set-cookie')!.split(';')[0];
 const response=await fetch(base+'/api/multiplayer/'+(i?'rooms/'+room+'/join':'rooms'),{method:'POST',headers:{cookie,'content-type':'application/json'},body:JSON.stringify({displayName:'QA Five '+(i+1),avatar:defaultAvatar,name:'Audio QA room',mode:q.body.mode==='binh_dinh'?'binh_dinh':'hoi_an'})});const view=await response.json() as any;if(!response.ok)throw Error(view.message);room=view.id;cookie+='; '+response.headers.get('set-cookie')!.split(';')[0];qaFive.set(i,{cookie,room});views.push(view);}
 r.json(views);
 }catch(e){next(e);}});
app.all('/api/qa/five/:listener/room',async(q,r,next)=>{try{const session=qaFive.get(Number(q.params.listener));if(!session)return void r.sendStatus(404);const response=await fetch('http://127.0.0.1:4182/api/multiplayer/rooms/'+session.room+(q.method==='POST'?'/action':''),{method:q.method,headers:{cookie:session.cookie,'content-type':'application/json'},...(q.method==='POST'?{body:JSON.stringify(q.body)}:{})});r.status(response.status).json(await response.json());}catch(e){next(e);}});
app.use("/api", (_q, r) =>
  r.status(404).json({ message: "QA route unavailable" }),
);
const vite = await createServer({
  root,
  plugins: [
    {
      name: "local-qa-public-json",
      enforce: "pre",
      resolveId(id) {
        const m = id.match(/public\/maps\/(hoi_an|binh_dinh)\.json$/);
        if (m) return "\0qa-map:" + m[1];
      },
      load(id) {
        if (id.startsWith("\0qa-map:"))
          return (
            "export default " +
            fs.readFileSync(
              path.join(root, "public/maps", id.slice(8) + ".json"),
              "utf8",
            )
          );
      },
    },
  ],
  server: {
    middlewareMode: true,
    host: "127.0.0.1",
    fs: { deny: [".env", ".env.*", "**/data/**", "**/.git/**"] },
  },
  appType: "custom",
});
app.use(vite.middlewares);
app.get('/qa/multiplayer-access',async(q,r)=>{r.type('html').send(await vite.transformIndexHtml(q.originalUrl,'<!doctype html><html lang="vi"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Local multiplayer access QA</title><body><h1>CMS QA · Kho tạm · Không ghi Production</h1><div id="root"></div><script type="module">import React from "react";import {createRoot} from "react-dom/client";import {MultiplayerAccessPanel} from "/src/components/views/MultiplayerAccessPanel.tsx";import "/src/components/views/admin-cms.css";createRoot(document.getElementById("root")).render(React.createElement(MultiplayerAccessPanel));</script></body></html>'));});
app.get('/qa/update-history',async(q,r)=>{r.type('html').send(await vite.transformIndexHtml(q.originalUrl,'<!doctype html><html lang="vi"><title>Public updates QA</title><div id="root"></div><script type="module">import React from "react";import {createRoot} from "react-dom/client";import {UpdateHistory} from "/src/experience/UpdateHistory.tsx";createRoot(document.getElementById("root")).render(React.createElement(UpdateHistory));</script>'));});
app.get('/qa/updates'  ,async(q,r)=>{r.type('html').send(await vite.transformIndexHtml(q.originalUrl,'<!doctype html><html lang="vi"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Local CMS updates QA</title><body><h1>CMS QA · Kho tạm · Không ghi Production</h1><div id="root"></div><script type="module">import React from "react";import {createRoot} from "react-dom/client";import {WebsiteUpdatesPanel} from "/src/components/views/WebsiteUpdatesPanel.tsx";import {UpdateHistory} from "/src/experience/UpdateHistory.tsx";import {roleGrants} from "/src/utils/permissions.ts";import "/src/components/views/admin-cms.css";createRoot(document.getElementById("root")).render(React.createElement(UpdatesQa));function UpdatesQa(){const [identity,setIdentity]=React.useState(null),[error,setError]=React.useState("");React.useEffect(()=>{fetch("/api/admin/session").then(r=>r.ok?r.json():null).then(d=>setIdentity(d?.user||null));},[]);async function login(e){e.preventDefault();const form=new FormData(e.currentTarget);const r=await fetch("/api/admin/login",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({username:form.get("username"),password:form.get("password")})});if(!r.ok){setError("Đăng nhập thất bại");return;}const session=await fetch("/api/admin/session");setIdentity((await session.json()).user);}return identity?React.createElement(React.Fragment,null,React.createElement("button",{onClick:async()=>{await fetch("/api/admin/logout",{method:"POST"});setIdentity(null);}},"Đăng xuất QA"),React.createElement(WebsiteUpdatesPanel,{identity,onLoginAgain:()=>setIdentity(null)})):React.createElement("form",{onSubmit:login},React.createElement("label",null,"Tên đăng nhập QA",React.createElement("input",{name:"username",autoComplete:"username"})),React.createElement("label",null,"Mật khẩu QA",React.createElement("input",{name:"password",type:"password",autoComplete:"current-password"})),React.createElement("button",{type:"submit"},"Đăng nhập QA"),error);}</script></body></html>'));});
app.get(['/qa/site','/quyen-rieng-tu'],async(q,r)=>{r.type('html').send(await vite.transformIndexHtml(q.originalUrl,'<!doctype html><html lang="vi"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Chòi Oi Đúng Bài | Khám phá Bài Chòi</title><body><div id="root"></div><script type="module">import React from "react";import {createRoot} from "react-dom/client";import App from "/src/App.tsx";import "/src/index.css";createRoot(document.getElementById("root")).render(React.createElement(App));</script></body></html>'));});
app.get('/qa/analytics',async(q,r)=>{r.type('html').send(await vite.transformIndexHtml(q.originalUrl,'<!doctype html><html lang="vi"><meta name="viewport" content="width=device-width,initial-scale=1"><title>QA thống kê local</title><body><h1>QA thống kê · kho tạm · Không phải Production</h1><div id="root"></div><script type="module">import React from "react";import {createRoot} from "react-dom/client";import {ExperienceAnalytics} from "/src/components/views/ExperienceAnalytics.tsx";import "/src/components/views/admin-cms.css";createRoot(document.getElementById("root")).render(React.createElement(ExperienceAnalytics));</script></body></html>'));});
app.get('/qa/listener',async(q,r)=>{r.type('html').send(await vite.transformIndexHtml(q.originalUrl,'<!doctype html><html lang="vi"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Independent listener QA</title><body style="background:#102d25;color:#fff3d4;font-family:sans-serif"><div id="root"></div><script type="module" src="/scripts/independent-listener-review.ts"></script></body></html>'));});
app.get('/qa/five',async(q,r)=>{r.type('html').send(await vite.transformIndexHtml(q.originalUrl,'<!doctype html><html lang="vi"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Five real audio listeners QA</title><body style="background:#102d25;color:#fff3d4;font-family:sans-serif"><div id="root"></div><script type="module" src="/scripts/five-listener-review.ts"></script></body></html>'));});
app.get('/qa/scene',async(q,r)=>{r.type('html').send(await vite.transformIndexHtml(q.originalUrl,'<!doctype html><html lang="vi"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Local scene review</title><body style="background:#102d25;color:#fff3d4;font-family:sans-serif"><div id="root"></div><script type="module" src="/scripts/scene-review.ts"></script></body></html>'));});
app.get("*", async (q, r, next) => {
  try {
    r.type("html").send(
      await vite.transformIndexHtml(
        q.originalUrl,
        `<!doctype html><html lang="vi"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Chòi Oi Đúng Bài | Khám phá Bài Chòi</title><body style="margin:0;background:#071d16;padding:16px"><p style="color:#e4cc81">LOCAL QA · Kho tạm · Không ghi Production</p><div id="root"></div><script type="module">import '/scripts/qa-audio-monitor.ts';import React from 'react';import {createRoot} from 'react-dom/client';import {AppProvider} from '/src/context/AppContext.tsx';import {BaiChoiSimulator} from '/src/components/simulator/BaiChoiSimulator.tsx';import {ExperienceTracking} from '/src/experience/PrivacyChoice.tsx';import '/src/index.css';import '/src/experience/experience.css';createRoot(document.getElementById('root')).render(React.createElement(AppProvider,null,React.createElement(React.Fragment,null,React.createElement(BaiChoiSimulator),React.createElement(ExperienceTracking),React.createElement("footer",null,React.createElement("a",{href:"/quyen-rieng-tu"},"Quyền riêng tư")))));</script></body></html>`,
      ),
    );
  } catch (e) {
    next(e);
  }
});
app.use((e: any, _q: any, r: any, _n: any) =>
  r.status(e.status || 500).json({ message: e.message }),
);
const server = app.listen(4182, "127.0.0.1", () =>
  console.log("LOCAL QA http://127.0.0.1:4182 · temporary store " + directory),
);
async function stop() {
  server.closeAllConnections();
  server.close();
  await vite.close();
  process.exit(0);
}
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
