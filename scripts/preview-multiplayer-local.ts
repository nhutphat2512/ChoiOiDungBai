import {installWebsiteUpdates} from '../server/websiteUpdates.ts';
import {roleGrants} from '../src/utils/permissions.ts';
/** Isolated QA server: localhost only, temporary documents, read-only source media.
 * No dotenv/CloudStore, no Supabase credentials or production writes. Optional local SFU only.
 * node --import tsx scripts/preview-multiplayer-local.ts
 */
import express from "express";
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
  voiceAdmin: () => null,
});
installWebsiteUpdates(app,db,(q:any,_r,n)=>{q.admin={id:'local-qa-admin',username:'QA local',role:'admin',grants:roleGrants.admin};n();});
installExperienceApi(
  app,
  db,
  (_q, r) => {
    r.status(401).json({ message: "QA server does not expose CMS writes." });
  },
  { analyticsEnabled: false },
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
const audioObservations:unknown[]=[];
app.post("/api/qa/audio-observation",(q,r)=>{const p=q.body;if(typeof p?.origin==="string"&&typeof p?.room==="string"&&[p.start,p.mediaTime,p.duration].every(Number.isFinite)){audioObservations.push({origin:p.origin,room:p.room,start:p.start,mediaTime:p.mediaTime,duration:p.duration});if(audioObservations.length>128)audioObservations.shift();}r.json({ok:true});});
app.get("/api/qa/audio-observations",(_q,r)=>r.json(audioObservations));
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
app.get('/qa/updates',async(q,r)=>{r.type('html').send(await vite.transformIndexHtml(q.originalUrl,'<!doctype html><html lang="vi"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Local CMS updates QA</title><body><h1>CMS QA · Kho tạm · Không ghi Production</h1><div id="root"></div><script type="module">import React from "react";import {createRoot} from "react-dom/client";import {WebsiteUpdatesPanel} from "/src/components/views/WebsiteUpdatesPanel.tsx";import {UpdateHistory} from "/src/experience/UpdateHistory.tsx";import {roleGrants} from "/src/utils/permissions.ts";import "/src/components/views/admin-cms.css";createRoot(document.getElementById("root")).render(React.createElement(WebsiteUpdatesPanel,{identity:{id:"local-qa-admin",role:"admin",grants:roleGrants.admin}}));</script></body></html>'));});
app.get('/qa/scene',async(q,r)=>{r.type('html').send(await vite.transformIndexHtml(q.originalUrl,'<!doctype html><html lang="vi"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Local scene review</title><body style="background:#102d25;color:#fff3d4;font-family:sans-serif"><div id="root"></div><script type="module" src="/scripts/scene-review.ts"></script></body></html>'));});
app.get("*", async (q, r, next) => {
  try {
    r.type("html").send(
      await vite.transformIndexHtml(
        q.originalUrl,
        `<!doctype html><html lang="vi"><meta name="viewport" content="width=device-width,initial-scale=1"><title>LOCAL QA · Bài Chòi</title><body style="margin:0;background:#071d16;padding:16px"><p style="color:#e4cc81">LOCAL QA · Kho tạm · Không ghi Production</p><div id="root"></div><script type="module">import '/scripts/qa-audio-monitor.ts';import React from 'react';import {createRoot} from 'react-dom/client';import {AppProvider} from '/src/context/AppContext.tsx';import {BaiChoiSimulator} from '/src/components/simulator/BaiChoiSimulator.tsx';import '/src/index.css';import '/src/experience/experience.css';createRoot(document.getElementById('root')).render(React.createElement(AppProvider,null,React.createElement(BaiChoiSimulator)));</script></body></html>`,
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
