import React, { useEffect, useRef, useState } from "react";
import { can, type AdminIdentity } from "../../utils/permissions.ts";
import {
  cueAt,
  type CaptionCue,
  type CaptionRecord,
} from "../../experience/types.ts";
import { useConfirmation } from "./ConfirmDialog.tsx";
async function request(method = "GET", body?: any) {
  const r = await fetch("/api/admin/subtitles", {
    method,
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await r.json();
  if (!r.ok) throw Error(data.message || "Không tải được phụ đề.");
  return data;
}
export function SubtitlesPanel({ identity }: { identity: AdminIdentity }) {
  const [generatedDrafts, setGeneratedDrafts] = useState<any[]>([]);
  const [inventory, setInventory] = useState<any[]>([]),
    [items, setItems] = useState<CaptionRecord[]>([]),
    [selected, setSelected] = useState<any>(null),
    [draft, setDraft] = useState<any>(null),
    [busy, setBusy] = useState(false),
    [dirty, setDirty] = useState(false),
    [message, setMessage] = useState(""),
    [failed, setFailed] = useState(false),
    [ack, setAck] = useState(false),
    [preview, setPreview] = useState("");
  const audio = useRef<HTMLAudioElement>(null);
  const { confirm, dialog } = useConfirmation();
  const publish = can(identity, "resources", "publish"),
    edit = can(identity, "resources", "edit") || publish;
  async function load() {
    const d = await request();
    setInventory(d.inventory);
    setGeneratedDrafts(d.generatedDrafts || []);
    setItems(d.items);
    return d;
  }
  useEffect(() => {
    void load().catch((e) => {
      setFailed(true);
      setMessage(e.message);
    });
  }, []);
  function change(patch: any) {
    setDraft((d: any) => ({ ...d, ...patch }));
    setDirty(true);
    setAck(false);
  }
  async function select(row: any) {
    if (dirty && !(await confirm("Bỏ thay đổi phụ đề chưa lưu?"))) return;
    const old =
      items.find((c) => c.audioId === row.audioId && c.cardId === row.cardId) ||
      generatedDrafts.find(
        (c) =>
          c.audioId === row.audioId &&
          c.cardId === row.cardId &&
          c.audioRevision === row.audioRevision,
      );
    setSelected(row);
    setDraft(
      old
        ? { ...old }
        : {
            revision: 0,
            cardId: row.cardId,
            audioId: row.audioId,
            audioRevision: row.audioRevision,
            duration: 0,
            cues: [],
            source: "",
            verifier: "",
            verification: "",
            status: "review",
            published: false,
          },
    );
    setAck(false);
    setDirty(false);
    setPreview("");
  }
  function cue(index: number, patch: Partial<CaptionCue>) {
    change({
      cues: draft.cues.map((c: CaptionCue, i: number) =>
        i === index ? { ...c, ...patch } : c,
      ),
    });
  }
  async function save() {
    if (!draft) return;
    if (
      (draft.status === "confirmed" || draft.published) &&
      !(await confirm(
        "Bạn xác nhận đã nghe và đối chiếu từng cue với đúng audio, nguồn và người kiểm chứng?",
      ))
    )
      return;
    setBusy(true);
    setFailed(false);
    try {
      const saved = await request("POST", {
        ...draft,
        audioRevision: selected.audioRevision,
        verifiedAgainstAudio: ack,
      });
      setDraft(saved);
      setDirty(false);
      await load();
      setMessage("Đã lưu phụ đề trên máy chủ. Audio gốc không thay đổi.");
    } catch (e) {
      setFailed(true);
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function importGenerated() {
    if (!edit || busy) return;
    const pending = generatedDrafts.filter(
      (d) =>
        !items.some((c) => c.audioId === d.audioId && c.cardId === d.cardId),
    );
    if (!pending.length) {
      setMessage("Không có bản nháp mới để nhập.");
      return;
    }
    if (
      !(await confirm(
        `Nhập ${pending.length} bản nháp nhận dạng tự động? Bản đã lưu được giữ nguyên, không công bố.`,
      ))
    )
      return;
    setBusy(true);
    setFailed(false);
    let count = 0;
    try {
      for (const d of pending) {
        await request("POST", {
          ...d,
          revision: 0,
          status: "review",
          published: false,
          verifiedAgainstAudio: false,
        });
        count++;
      }
      await load();
      setMessage(
        `Đã nhập ${count} bản nháp. Cần nghe đối chiếu trước khi công bố.`,
      );
    } catch (e) {
      await load().catch(() => {});
      setFailed(true);
      setMessage(
        `Đã nhập ${count} bản; dừng do lỗi: ${(e as Error).message}. Bản đã lưu không bị ghi đè.`,
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="cms-access" data-cms-dirty={dirty}>
      <h1>Phụ đề câu thai</h1>
      <p>
        Chỉ công bố transcript đã nghe đối chiếu. Văn bản giải thích/CMS không
        tự được coi là nguyên văn lời hô.
      </p>
      {dialog}
      {edit && generatedDrafts.length > 0 && (
        <button disabled={busy || dirty} onClick={() => void importGenerated()}>
          {busy ? "Đang nhập bản nháp…" : "Nhập bản nháp từ audio"}
        </button>
      )}
      {generatedDrafts.length > 0 && (
        <p>
          {generatedDrafts.length} bản nháp nhận dạng có timestamp đang sẵn
          sàng. Chưa được xác minh hoặc công bố.
        </p>
      )}
      {message && <p role={failed ? "alert" : "status"}>{message}</p>}
      <div className="cms-caption-layout">
        <div>
          <button
            onClick={() => void load().catch((e) => setMessage(e.message))}
          >
            Tải lại danh mục
          </button>
          {inventory.map((row) => (
            <button
              className="cms-caption-item"
              key={row.chantId}
              onClick={() => void select(row)}
            >
              <strong>
                {row.cardTitle} ·{" "}
                {row.mode === "hoi_an" ? "Hội An" : "Bình Định"}
              </strong>
              <small>{row.audioTitle}</small>
              <span>
                {row.needsVerification
                  ? "Chờ kiểm chứng phụ đề"
                  : row.captionStatus === "confirmed"
                    ? "Đã xác nhận"
                    : "Bản nháp / chờ kiểm chứng"}
              </span>
            </button>
          ))}
          {!inventory.length && <p>Chưa có liên kết câu thai/audio.</p>}
        </div>
        <div>
          {selected && draft ? (
            <>
              <h2>{selected.cardTitle}</h2>
              {selected.audioUrl ? (
                <audio
                  ref={audio}
                  controls
                  src={selected.audioUrl + "?v=" + selected.audioRevision}
                  onLoadedMetadata={() => {
                    const duration = audio.current?.duration;
                    if (
                      edit &&
                      Number.isFinite(duration) &&
                      duration! > 0 &&
                      Math.abs(draft.duration - duration!) > 0.05
                    )
                      change({ duration });
                  }}
                  onTimeUpdate={() =>
                    setPreview(
                      cueAt(draft.cues, audio.current?.currentTime || 0),
                    )
                  }
                />
              ) : (
                <p>Chưa có file audio để đối chiếu.</p>
              )}
              <output className="cms-caption-preview">
                {preview || "Xem trước phụ đề theo thời gian audio"}
              </output>
              <details>
                <summary>
                  Văn bản CMS tham khảo — chưa phải transcript được xác nhận
                </summary>
                <p>{selected.resourceText || "Chưa có văn bản."}</p>
                <p>Nguồn metadata: {selected.resourceSource || "Chưa có"}</p>
                <p>
                  Ghi chú metadata: {selected.resourceVerification || "Chưa có"}
                </p>
              </details>
              <fieldset
                disabled={busy || !edit || (draft.published && !publish)}
              >
                <label>
                  Thời lượng audio (giây)
                  <input
                    type="number"
                    min="0"
                    step=".01"
                    value={draft.duration}
                    onChange={(e) =>
                      change({ duration: Number(e.target.value) })
                    }
                  />
                </label>
                {draft.cues.map((c: CaptionCue, i: number) => (
                  <div className="cms-caption-cue" key={c.id}>
                    <label>
                      Bắt đầu
                      <input
                        aria-label={"Bắt đầu cue " + (i + 1)}
                        type="number"
                        min="0"
                        step=".01"
                        value={c.start}
                        onChange={(e) =>
                          cue(i, { start: Number(e.target.value) })
                        }
                      />
                    </label>
                    <label>
                      Kết thúc
                      <input
                        aria-label={"Kết thúc cue " + (i + 1)}
                        type="number"
                        min="0"
                        step=".01"
                        value={c.end}
                        onChange={(e) =>
                          cue(i, { end: Number(e.target.value) })
                        }
                      />
                    </label>
                    <textarea
                      aria-label={"Nguyên văn cue " + (i + 1)}
                      value={c.text}
                      onChange={(e) => cue(i, { text: e.target.value })}
                    />
                    <button
                      onClick={() =>
                        change({
                          cues: draft.cues.filter(
                            (_: any, n: number) => n !== i,
                          ),
                        })
                      }
                    >
                      Xóa cue
                    </button>
                    <button
                      onClick={() => {
                        if (audio.current) {
                          audio.current.currentTime = c.start;
                          void audio.current
                            .play()
                            .catch(() =>
                              setMessage(
                                "Bấm nút phát audio để nghe từ cue này.",
                              ),
                            );
                        }
                      }}
                    >
                      Nghe từ đoạn
                    </button>
                  </div>
                ))}
                <button
                  onClick={() => {
                    const end = draft.cues.at(-1)?.end || 0;
                    change({
                      cues: [
                        ...draft.cues,
                        {
                          id: crypto.randomUUID(),
                          start: end,
                          end: Math.min(draft.duration || end + 5, end + 5),
                          text: "",
                        },
                      ],
                    });
                  }}
                >
                  Thêm đoạn phụ đề
                </button>
                <label>
                  Nguồn nguyên văn
                  <textarea
                    value={draft.source}
                    onChange={(e) => change({ source: e.target.value })}
                  />
                </label>
                <label>
                  Người kiểm chứng
                  <input
                    value={draft.verifier}
                    onChange={(e) => change({ verifier: e.target.value })}
                  />
                </label>
                <label>
                  Ghi chú đối chiếu
                  <textarea
                    value={draft.verification}
                    onChange={(e) => change({ verification: e.target.value })}
                  />
                </label>
                <label>
                  Trạng thái
                  <select
                    value={draft.status}
                    onChange={(e) =>
                      change({ status: e.target.value, published: false })
                    }
                  >
                    <option value="draft">Bản nháp</option>
                    <option value="review">Chờ kiểm chứng phụ đề</option>
                    <option value="confirmed" disabled={!publish}>
                      Đã xác nhận
                    </option>
                  </select>
                </label>
                <label>
                  <input
                    type="checkbox"
                    disabled={!publish || draft.status !== "confirmed"}
                    checked={draft.published}
                    onChange={(e) => change({ published: e.target.checked })}
                  />{" "}
                  Công bố bản đã xác nhận
                </label>
                <label>
                  <input
                    type="checkbox"
                    disabled={!publish}
                    checked={ack}
                    onChange={(e) => setAck(e.target.checked)}
                  />{" "}
                  Tôi đã đối chiếu từng cue với đúng bản audio hiện tại, không
                  dùng phần giải thích làm lời hô.
                </label>
                <button disabled={busy || !dirty} onClick={() => void save()}>
                  {busy ? "Đang lưu…" : "Lưu phụ đề"}
                </button>
              </fieldset>
            </>
          ) : (
            <p>Chọn quân bài/audio để nghe, chia cue và kiểm chứng.</p>
          )}
        </div>
      </div>
    </section>
  );
}
