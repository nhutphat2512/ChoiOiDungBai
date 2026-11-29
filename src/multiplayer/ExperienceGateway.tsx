import { AvatarCustomizer, AvatarExtras } from "./AvatarCustomizer.tsx";
import { trackExperience } from "../experience/analytics.ts";
import React, { useEffect, useRef, useState } from "react";
import {
  RoomClient,
  multiplayerRequest,
  type OnlineSession,
} from "./client.ts";
import {
  defaultAvatar,
  shirtColors,
  hairColors,
  cleanName,
  cleanAvatar,
  type Avatar,
  type RoomView,
  type MapMode,
} from "./protocol.ts";
import { VoiceController, type VoiceState } from "./VoiceController.ts";
import { AvatarPreview } from "./AvatarPreview.tsx";
const initialVoice: VoiceState = {
  connected: false,
  mic: false,
  listening: true,
  volume: 0.65,
  speakers: [],
  microphones: {},
  error: "",
};
export function ExperienceGateway({
  render,
}: {
  render: (online?: OnlineSession, avatar?: Avatar) => React.ReactNode;
}) {
  const invited =
    window.location.pathname.match(/^\/room\/([A-Za-z0-9_-]{12})\/?$/)?.[1] ||
    "";
  const [screen, setScreen] = useState<
      "choose" | "solo" | "room" | "single-setup"
    >(invited ? "room" : "choose"),
    [id, setId] = useState(invited),
    [name, setName] = useState(""),
    [roomName, setRoomName] = useState("Hội cùng bạn bè"),
    [mode, setMode] = useState<MapMode>("hoi_an"),
    [avatar, setAvatar] = useState<Avatar>(defaultAvatar),
    [view, setView] = useState<RoomView | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState(""),
    [voiceState, setVoiceState] = useState(initialVoice),
    [info, setInfo] = useState<any>(null),
    [muted, setMuted] = useState<string[]>([]);
  const client = useRef<RoomClient | null>(null),
    voice = useRef<VoiceController | null>(null);
  useEffect(() => {
    try {
      const p = JSON.parse(localStorage.getItem("choioi-avatar-v1") || "null");
      if (p) {
        setName(p.name || "");
        setAvatar(cleanAvatar(p.avatar || defaultAvatar));
      }
    } catch {}
    return () => {
      client.current?.stop();
      voice.current?.dispose();
    };
  }, []);
  useEffect(() => {
    if (!id || id.length !== 12) return;
    let cancelled = false;
    void multiplayerRequest("rooms/" + encodeURIComponent(id) + "/info")
      .then((d) => {
        if (!cancelled) {
          setInfo(d);
          setMode(d.mode);
        }
      })
      .catch((e) => {
        if (!cancelled) {
          setInfo(null);
          setError(e.message);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [id]);
  useEffect(() => {
    voice.current?.setDucked(view?.game.call?.phase === "chant");
  }, [view?.game.call?.phase]);
  useEffect(() => {
    if (!view) return;
    const phase = view.game.status;
    if (phase === "playing")
      void trackExperience("game_start", {
        map: view.mode,
        mode: "multiplayer",
        shared: view.id + ":" + view.game.round + ":" + view.selfId,
      });
    if (phase === "finished") {
      void trackExperience("game_complete", {
        map: view.mode,
        mode: "multiplayer",
        shared: view.id + ":" + view.game.round + ":" + view.selfId,
      });
      if (view.hostId === view.selfId)
        void trackExperience("multiplayer_complete", {
          map: view.mode,
          mode: "multiplayer",
          shared: view.id + ":" + view.game.round,
        });
    }
  }, [view?.game.status, view?.game.round, view?.hostId]);
  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function enter(create: boolean) {
    const displayName = cleanName(name);
    const v = await multiplayerRequest(
      create ? "rooms" : "rooms/" + encodeURIComponent(id) + "/join",
      "POST",
      { name: roomName, displayName, mode, avatar },
    );
    try {
      localStorage.setItem(
        "choioi-avatar-v1",
        JSON.stringify({ name: displayName, avatar }),
      );
    } catch {}
    client.current?.stop();
    setView(v);
    if (create)
      void trackExperience("room_created", {
        map: v.mode,
        mode: "multiplayer",
        shared: v.id,
      });
    void trackExperience("room_joined", {
      map: v.mode,
      mode: "multiplayer",
      shared: v.id + ":" + v.selfId,
    });
    void trackExperience("map_selected", {
      map: v.mode,
      mode: "multiplayer",
      once: "room:" + v.id,
    });
    setId(v.id);
    client.current = new RoomClient(v, setView, setError, () => {
      voice.current?.dispose();
      voice.current = null;
      client.current = null;
      setView(null);
      setVoiceState(initialVoice);
      setScreen("room");
    });
    voice.current?.dispose();
    voice.current = new VoiceController(
      () => multiplayerRequest("rooms/" + v.id + "/voice-token", "POST", {}),
      setVoiceState,
    );
    window.history.replaceState(null, "", "/room/" + v.id);
  }
  async function action(type: string, extra: object = {}) {
    await run(async () => {
      await client.current?.action(type, extra);
    });
  }
  async function leave() {
    try {
      await client.current?.action("leave");
    } catch {}
    client.current?.stop();
    client.current = null;
    voice.current?.dispose();
    voice.current = null;
    setVoiceState(initialVoice);
    setView(null);
    window.history.replaceState(null, "", "/");
    setScreen("choose");
  }
  if (screen === "single-setup")
    return (
      <section className="mp-gateway">
        <h2>Tạo nhân vật · Chơi một mình</h2>
        <AvatarCustomizer
          avatar={avatar}
          setAvatar={setAvatar}
          name={name}
          setName={setName}
        />
        <div className="mp-buttons">
          <button
            onClick={() => {
              try {
                const displayName = cleanName(name);
                localStorage.setItem(
                  "choioi-avatar-v1",
                  JSON.stringify({ name: displayName, avatar }),
                );
                setScreen("solo");
                setError("");
              } catch (e) {
                setError((e as Error).message);
              }
            }}
          >
            Vào trải nghiệm
          </button>
          <button onClick={() => setScreen("choose")}>Quay lại</button>
        </div>
        {error && <p role="alert">{error}</p>}
      </section>
    );
  if (screen === "solo")
    return (
      <>
        {render(undefined, avatar)}
        <button
          className="mp-switch"
          onClick={() => {
            if (window.confirm("Rời trải nghiệm hiện tại để đổi chế độ?"))
              setScreen("choose");
          }}
        >
          Chế độ chơi
        </button>
      </>
    );
  if (view && client.current) {
    const me = view.members.find((m) => m.id === view.selfId),
      host = view.hostId === view.selfId,
      game = view.game,
      hand = game.hands[view.selfId],
      link = window.location.origin + "/room/" + view.id;
    return (
      <div className="mp-world">
        {render({ view, client: client.current }, avatar)}
        <aside className="mp-hud" aria-label="Phòng multiplayer">
          <details open={game.status === "lobby"}>
            <summary>
              {view.name} · {view.mode === "hoi_an" ? "Hội An" : "Bình Định"} ·{" "}
              {view.members.filter((m) => !m.bot).length}/9 người
            </summary>
            <p>
              Mã phòng: <strong>{view.id}</strong> ·{" "}
              {view.members.filter((m) => m.bot).length} BOT
            </p>
            <div className="mp-buttons">
              <button
                onClick={() =>
                  void run(async () => {
                    await navigator.clipboard.writeText(link);
                    setNotice("Đã sao chép link mời.");
                  })
                }
              >
                Sao chép link
              </button>
              {!!navigator.share && (
                <button
                  onClick={() =>
                    void navigator
                      .share({ title: view.name, url: link })
                      .catch(() => {})
                  }
                >
                  Chia sẻ
                </button>
              )}
            </div>
            <ol className="mp-slots">
              {[...view.members]
                .sort((a, b) => a.seat - b.seat)
                .map((m) => (
                  <li key={m.seat} data-slot-id={"slot-" + m.seat}>
                    <strong>
                      Chòi {m.seat + 1} · {m.name}{" "}
                      {!m.bot &&
                      (m.id === view.selfId
                        ? voiceState.mic
                        : voiceState.microphones[m.id])
                        ? "🎙"
                        : ""}
                    </strong>
                    <span>
                      {m.bot ? "BOT" : "Người chơi"} ·{" "}
                      {m.ready ? "Sẵn sàng" : "Chưa sẵn sàng"}
                      {m.id === view.hostId ? " · Chủ phòng" : ""}
                      {voiceState.speakers.includes(m.id) ? " · Đang nói" : ""}
                    </span>
                    {host && game.status === "lobby" && (
                      <label>
                        Chọn chòi
                        <select
                          value={m.seat}
                          onChange={(e) =>
                            void action("seat", {
                              memberId: m.id,
                              seat: Number(e.target.value),
                            })
                          }
                        >
                          {Array.from({ length: 9 }, (_, i) => (
                            <option key={i} value={i}>
                              Chòi {i + 1}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                    {!m.bot && m.id !== view.selfId && (
                      <button
                        onClick={() => {
                          const next = !muted.includes(m.id);
                          setMuted((old) =>
                            next
                              ? [...old, m.id]
                              : old.filter((id) => id !== m.id),
                          );
                          voice.current?.muteParticipant(m.id, next);
                        }}
                      >
                        {muted.includes(m.id)
                          ? "Bật nghe người này"
                          : "Tắt nghe người này"}
                      </button>
                    )}
                  </li>
                ))}
            </ol>
          </details>
          <div className="mp-buttons">
            {game.status === "lobby" && (
              <button
                disabled={busy}
                onClick={() => void action("ready", { ready: !me?.ready })}
              >
                {me?.ready ? "Hủy sẵn sàng" : "Sẵn sàng"}
              </button>
            )}
            {host && game.status === "lobby" && (
              <button
                disabled={busy || view.members.some((m) => !m.bot && !m.ready)}
                onClick={() => void action("start")}
              >
                Bắt đầu · đủ 9 slot
              </button>
            )}
            {host &&
              game.status === "playing" &&
              (!game.call || game.call.phase === "resolved") && (
                <button onClick={() => void action("next")}>
                  Hô lượt tiếp
                </button>
              )}
            {game.call?.phase === "claim" && (
              <button
                disabled={
                  !hand?.ids.includes(game.call.card.id) ||
                  game.call.claims.includes(view.selfId)
                }
                onClick={() => void action("claim")}
              >
                Báo trúng
              </button>
            )}
            {host && game.status === "finished" && (
              <>
                <button onClick={() => void action("reward")}>
                  Trao thưởng minh họa
                </button>
                <button onClick={() => void action("again")}>Ván mới</button>
              </>
            )}
            <button onClick={() => void leave()}>Rời phòng</button>
            {host && (
              <button
                onClick={() => {
                  if (window.confirm("Đóng phòng với tất cả người tham gia?"))
                    void action("close").then(() => leave());
                }}
              >
                Đóng phòng
              </button>
            )}
          </div>
          <p className="mp-culture">
            {view.cards.every((c) => c.isDemo)
              ? "DEMO · Thẻ kiểm thử, không phải câu thai truyền thống."
              : "Trải nghiệm nhập môn · Quy trình địa phương còn cần đối chiếu khảo sát."}
          </p>
          <p role="status">
            {error ||
              notice ||
              {
                lobby: "Mọi người sẵn sàng rồi chủ phòng bắt đầu.",
                playing:
                  game.call?.phase === "chant"
                    ? "Đang nghe hô thai…"
                    : game.call?.phase === "claim"
                      ? "Đối chiếu thẻ và báo trúng trong 5 giây."
                      : "Chờ chủ phòng hô lượt tiếp.",
                finished: game.winners.length
                  ? "Tới: " +
                    game.winners
                      .map((id) => view.members.find((m) => m.id === id)?.name)
                      .join(", ")
                  : "Đã hết lượt gọi.",
              }[game.status]}
          </p>
          {game.call?.phase === "chant" && (
            <button
              onClick={() =>
                void run(async () => {
                  await client.current?.retryAudio?.();
                })
              }
            >
              Cho phép / nghe lại hô thai
            </button>
          )}
          <section aria-label="Voice tùy chọn">
            <div className="mp-buttons">
              <button
                disabled={!voiceState.connected}
                aria-pressed={voiceState.mic}
                onClick={() => void voice.current?.setMic(!voiceState.mic)}
              >
                Micro: {voiceState.mic ? "Bật 🎙" : "Tắt ⊘"}
              </button>
              <button
                disabled={!voiceState.connected}
                aria-pressed={voiceState.listening}
                onClick={() =>
                  voice.current?.setListening(!voiceState.listening)
                }
              >
                Voice: {voiceState.listening ? "Bật nghe" : "Tắt nghe"}
              </button>
              {!voiceState.connected ? (
                <button onClick={() => void voice.current?.connect()}>
                  Kết nối voice
                </button>
              ) : (
                <button onClick={() => void voice.current?.disconnect()}>
                  Thoát voice
                </button>
              )}
            </div>
            <label>
              Âm lượng voice
              <input
                aria-label="Âm lượng voice"
                type="range"
                min="0"
                max="1"
                step=".05"
                value={voiceState.volume}
                onChange={(e) =>
                  voice.current?.setVolume(Number(e.target.value))
                }
              />
            </label>
            {voiceState.error && <p role="status">{voiceState.error}</p>}
            <small>Không ghi âm. Tắt voice không tắt tiếng hô thai.</small>
          </section>
        </aside>
        {hand && (
          <section className="mp-hand" aria-label="Thẻ của bạn">
            {hand.plaque && (
              <img alt={hand.plaque.name} src={hand.plaque.imageUrl} />
            )}
            <div>
              {hand.ids.map((id) => {
                const c = view.cards.find((c) => c.id === id);
                return (
                  <span key={id} data-matched={hand.matched.includes(id)}>
                    {c?.imageUrl && <img alt="" src={c.imageUrl} />} {c?.name}{" "}
                    {hand.matched.includes(id) ? "⚑" : ""}
                  </span>
                );
              })}
            </div>
            <strong>
              {hand.matched.length}/3 cờ · Quân vừa gọi:{" "}
              {game.call?.phase === "chant"
                ? "Đang hô…"
                : game.call?.card.name || "Chưa có"}
            </strong>
          </section>
        )}
      </div>
    );
  }
  return (
    <section className="mp-gateway">
      <h2>{screen === "choose" ? "Vào hội Bài Chòi" : "Chơi cùng bạn bè"}</h2>
      {screen === "choose" ? (
        <>
          <p>Chọn cách trải nghiệm. Chơi một mình không cần đăng nhập.</p>
          <div className="mp-buttons">
            <button
              onClick={() => {
                void trackExperience("experience_start", { mode: "single" });
                setScreen("single-setup");
              }}
            >
              Chơi một mình
            </button>
            <button
              onClick={() => {
                void trackExperience("experience_start", {
                  mode: "multiplayer",
                });
                setScreen("room");
              }}
            >
              Chơi cùng bạn bè
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="mp-setup">
            <div>
              <AvatarPreview avatar={avatar} />
              <label>
                Tên nhân vật
                <input
                  maxLength={24}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="nickname"
                />
              </label>
              <label>
                Nhân vật
                <select
                  value={avatar.gender}
                  onChange={(e) =>
                    setAvatar({
                      ...avatar,
                      gender: e.target.value as Avatar["gender"],
                    })
                  }
                >
                  <option value="male">Nam</option>
                  <option value="female">Nữ</option>
                </select>
              </label>
              <label>
                Màu áo
                <select
                  value={avatar.shirt}
                  onChange={(e) =>
                    setAvatar({ ...avatar, shirt: Number(e.target.value) })
                  }
                >
                  {shirtColors.map((c, i) => (
                    <option key={c} value={c}>
                      {["Nâu đất", "Xanh trầm", "Xanh lam", "Be rêu"][i]}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Màu tóc
                <select
                  value={avatar.hair}
                  onChange={(e) =>
                    setAvatar({ ...avatar, hair: Number(e.target.value) })
                  }
                >
                  {hairColors.map((c, i) => (
                    <option key={c} value={c}>
                      {["Đen", "Nâu", "Nâu xám"][i]}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={avatar.headscarf}
                  onChange={(e) =>
                    setAvatar({ ...avatar, headscarf: e.target.checked })
                  }
                />{" "}
                Khăn đầu
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={avatar.longTunic}
                  onChange={(e) =>
                    setAvatar({ ...avatar, longTunic: e.target.checked })
                  }
                />{" "}
                Vạt áo dài hơn
              </label>
              <AvatarExtras avatar={avatar} setAvatar={setAvatar} />
            </div>
            <div>
              <h3>Tạo phòng riêng bằng link</h3>
              <label>
                Tên phòng
                <input
                  value={roomName}
                  maxLength={24}
                  onChange={(e) => setRoomName(e.target.value)}
                />
              </label>
              <label>
                Bối cảnh
                <select
                  value={mode}
                  onChange={(e) => setMode(e.target.value as MapMode)}
                >
                  <option value="hoi_an">Hội An</option>
                  <option value="binh_dinh">Bình Định</option>
                </select>
              </label>
              <button
                disabled={busy}
                onClick={() => void run(() => enter(true))}
              >
                Tạo phòng
              </button>
              <h3>Tham gia phòng</h3>
              <label>
                Mã phòng hoặc link
                <input
                  value={id}
                  onChange={(e) => {
                    const v = e.target.value;
                    setId(
                      v.match(/\/room\/([A-Za-z0-9_-]{12})/)?.[1] || v.trim(),
                    );
                  }}
                />
              </label>
              {info && (
                <p>
                  {info.name} ·{" "}
                  {info.mode === "hoi_an" ? "Hội An" : "Bình Định"} ·{" "}
                  {info.humans}/9 người
                </p>
              )}
              <button
                disabled={busy || id.length !== 12}
                onClick={() => void run(() => enter(false))}
              >
                Vào phòng
              </button>
              <button onClick={() => setScreen("choose")}>Quay lại</button>
            </div>
          </div>
          {error && <p role="alert">{error}</p>}
          <p>
            Phòng online luôn có 9 slot. Bot lấp chỗ còn thiếu, micro mặc định
            tắt.
          </p>
        </>
      )}
    </section>
  );
}
