import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import generated from "../../resources/subtitle-drafts/asr-drafts.json" with { type: "json" };
import { cueAt } from "../experience/types.ts";
test("ASR inventory accounts for every chant recording and drafts retain real recognizer timestamps without publishing", () => {
  assert.equal(generated.inventory.length, 21);
  assert.equal(new Set(generated.inventory.map((x) => x.audioId)).size, 21);
  assert.equal(generated.published, false);
  assert.equal(generated.drafts.length, 21);
  for (const d of generated.drafts) {
    assert.equal(d.status, "review");
    assert.equal(d.published, false);
    assert.equal(d.revision, 0);
    assert.match(d.source, /SHA-256 [a-f0-9]{64}/);
    assert.ok(d.duration > 0);
    let end = 0;
    for (const cue of d.cues) {
      assert.ok(cue.start >= end);
      assert.ok(cue.end > cue.start && cue.end <= d.duration);
      assert.ok(cue.text.trim().length > 0);
      assert.equal(cueAt([cue], cue.start), cue.text);
      assert.equal(cueAt([cue], cue.end), "");
      end = cue.end;
    }
  }
  assert.ok(generated.drafts.some((d) => d.mode === "hoi_an"));
  assert.ok(generated.drafts.some((d) => d.mode === "binh_dinh"));
});
test("batch import preserves saved records and runtime still gates unpublished cues", () => {
  const panel = fs.readFileSync(
    new URL("../components/views/SubtitlesPanel.tsx", import.meta.url),
    "utf8",
  );
  assert.match(panel, /!items.some/);
  assert.match(panel, /revision: 0|revision:0/);
  assert.match(panel, /published: false|published:false/);
  const runtime = fs.readFileSync(
    new URL("../../server/experienceApi.ts", import.meta.url),
    "utf8",
  );
  assert.match(runtime, /s\.published/);
  assert.match(runtime, /s\.status === "confirmed"/);
  assert.match(runtime, /s\.audioRevision === audio\.revision/);
});
