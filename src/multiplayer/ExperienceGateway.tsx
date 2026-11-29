import { GamePanels, useGamePanel, PanelSurface, useActiveGamePanel } from "./GamePanels.tsx";
import { Users, Mic, MicOff, Volume2, VolumeX, X, Copy, Share2, Bot, UserRound, Check } from "lucide-react";
import { AvatarCustomizer } from "./AvatarCustomizer.tsx";
import { Tutorial } from "../experience/Tutorial.tsx";
import { trackExperience } from "../experience/analytics.ts";
import React, { useEffect, useRef, useState } from "react";
import {
  RoomClient,
  multiplayerRequest,
  type OnlineSession,
} from "./client.ts";
import {
  defaultAvatar,
  cleanName,
  cleanAvatar,
  type Avatar,
  type RoomView,
  type MapMode,
} from "./protocol.ts";
import { VoiceController, type VoiceState } from "./VoiceController.ts";
const initialVoice: VoiceState = {
  connected: false,
  mic: false,
  listening: true,
  volume: 0.65,
  speakers: [],
  microphones: {},
  error: "",
};
function Gateway({
  render,
}: {
  render: (
    online?: OnlineSession,
    avatar?: Avatar,
    onExit?: () => void,
  ) => React.ReactNode;
}) {
  const activePanel = useActiveGamePanel();
  const [roomOpen,setRoomOpen] = useGamePanel("room");
  const invited =
    window.location.pathname.match(/^\/room\/([A-Za-z0-9_-]{12})\/?$/)?.[1] ||
    "";
  const [screen, setScreen] = useState<
      "choose" | "solo" | "room" | "single-setup" | "tutorial"
    >(invited ? "tutorial" : "choose"),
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
  const [journey, setJourney] = useState<"single" | "multiplayer">(
    invited ? "multiplayer" : "single",
  );
  const busyRef = useRef(false),
    createRequestId = useRef(crypto.randomUUID());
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
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }
  async function enter(create: boolean) {
    const displayName = cleanName(name);
    const v = await multiplayerRequest(
      create ? "rooms" : "rooms/" + encodeURIComponent(id) + "/join",
      "POST",
      {
        name: roomName,
        displayName,
        mode,
        avatar,
        ...(create ? { createRequestId: createRequestId.current } : {}),
      },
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
    setId("");
    createRequestId.current = crypto.randomUUID();
    setInfo(null);
    window.history.replaceState(null, "", "/");
    setScreen("choose");
  }
  if (screen === "tutorial")
    return (
      <section className="mp-gateway">
        <Tutorial
          embedded
          autoStart
          onComplete={() => setScreen("single-setup")}
        />
      </section>
    );
  if (screen === "single-setup")
    return (
      <section className="mp-gateway">
        <h2>Tạo nhân vật của bạn</h2>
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
                try {
                  localStorage.setItem(
                    "choioi-avatar-v1",
                    JSON.stringify({ name: displayName, avatar }),
                  );
                } catch {}
                setScreen(journey === "single" ? "solo" : "room");
                setError("");
              } catch (e) {
                setError((e as Error).message);
              }
            }}
          >
            Tiếp tục
          </button>
          <button onClick={() => setScreen("tutorial")}>Quay lại</button>
          <button onClick={() => setAvatar({ ...defaultAvatar })}>
            Đặt lại mặc định
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
      </section>
    );
  if (screen === "solo")
    return (
      <>
        {render(undefined, avatar, () => {
          if (window.confirm("Rời trải nghiệm hiện tại?")) setScreen("choose");
        })}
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
        <div className="mp-quick" aria-label="Công cụ multiplayer">
          <button data-panel-trigger aria-label="Người chơi" aria-expanded={roomOpen} onClick={()=>setRoomOpen(v=>!v)}><Users size={19}/><span>{view.members.filter(m=>!m.bot).length}</span></button>
          <button aria-label={voiceState.connected ? (voiceState.mic ? "Tắt micro" : "Bật micro") : "Kết nối voice"} aria-pressed={voiceState.mic} onClick={()=>void (voiceState.connected?voice.current?.setMic(!voiceState.mic):voice.current?.connect())}>{voiceState.mic?<Mic size={19}/>:<MicOff size={19}/>}</button>
          <button aria-label={voiceState.listening?"Tắt nghe voice":"Bật nghe voice"} aria-pressed={voiceState.listening} onClick={()=>voice.current?.setListening(!voiceState.listening)}>{voiceState.listening?<Volume2 size={19}/>:<VolumeX size={19}/>}</button>
        </div>
        {roomOpen && <PanelSurface className="mp-hud" label="Phòng multiplayer">
          <header><div><strong>{view.name}</strong><small>{view.mode==="hoi_an"?"Hội An":"Bình Định"} · {view.members.filter(m=>!m.bot).length} người · {view.members.filter(m=>m.bot).length} bot</small></div><button aria-label="Đóng phòng chờ" onClick={()=>setRoomOpen(false)}><X size={18}/></button></header>
          <div className="mp-room-code"><code>{view.id}</code><button aria-label="Sao chép link mời" onClick={()=>void run(async()=>{await navigator.clipboard.writeText(link);setNotice("Đã sao chép link mời.");})}><Copy size={16}/></button>{!!navigator.share&&<button aria-label="Chia sẻ link" onClick={()=>void navigator.share({title:view.name,url:link}).catch(()=>{})}><Share2 size={16}/></button>}</div>
          <ol className="mp-slots">
            {[...view.members].sort((a,b)=>a.seat-b.seat).map(m=><li key={m.id} data-slot-id={"slot-"+m.seat}>
              {m.bot?<Bot size={17}/>:<UserRound size={17}/>}
              <div><strong>{m.name}</strong><small>Chòi {m.seat+1} · {m.bot?"BOT":m.departed?"Mất kết nối · giữ chỗ":m.ready?"Sẵn sàng":"Chưa sẵn sàng"}{m.id===view.hostId?" · Chủ phòng":""}{voiceState.speakers.includes(m.id)?" · Đang nói":""}</small></div>
              {m.ready&&<Check size={15}/>}
              {!m.bot&&m.id!==view.selfId&&<button aria-label={(muted.includes(m.id)?"Bật nghe ":"Tắt nghe ")+m.name} onClick={()=>{const next=!muted.includes(m.id);setMuted(old=>next?[...old,m.id]:old.filter(id=>id!==m.id));voice.current?.muteParticipant(m.id,next);}}>{muted.includes(m.id)?<VolumeX size={15}/>:<Volume2 size={15}/>}</button>}
            </li>)}
          </ol>
          {host&&game.status==="lobby"&&<div className="mp-bots"><span>Bot · {9-view.members.length} chỗ trống</span><button disabled={busy||!view.members.some(m=>m.bot)} aria-label="Bớt bot" onClick={()=>void action("bots",{count:view.members.filter(m=>m.bot).length-1})}>−</button><output>{view.members.filter(m=>m.bot).length}</output><button disabled={busy||view.members.length>=9} aria-label="Thêm bot" onClick={()=>void action("bots",{count:view.members.filter(m=>m.bot).length+1})}>+</button></div>}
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
                Bắt đầu ván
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
            <p role="status">{voiceState.connecting ? "Đang kết nối voice…" : voiceState.connected ? "Voice đã kết nối" : "Voice chưa kết nối"}</p>
            <small>{client.current.motion.status}</small>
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
                <button disabled={voiceState.connecting} onClick={() => void voice.current?.connect()}>
                  {voiceState.connecting ? "Đang kết nối…" : "Kết nối voice"}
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
        </PanelSurface>}
        {!activePanel && (error || voiceState.error) && <p role="status" className="mp-alert">{error || voiceState.error}</p>}
        {!roomOpen && game.status !== "lobby" && <div className="mp-round-actions">
          {host && game.status==="playing" && (!game.call || game.call.phase==="resolved") && <button onClick={()=>void action("next")}>Hô lượt tiếp</button>}
          {game.call?.phase==="claim" && <button disabled={!hand?.ids.includes(game.call.card.id)||game.call.claims.includes(view.selfId)} onClick={()=>void action("claim")}>Báo trúng</button>}
          {game.call?.phase==="chant" && <button onClick={()=>void run(async()=>{await client.current?.retryAudio?.();})}>Nghe hô thai</button>}
          {host && game.status==="finished" && <><button onClick={()=>void action("reward")}>Trao thưởng</button><button onClick={()=>void action("again")}>Ván mới</button></>}
        </div>}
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
      <h2>{screen === "choose" ? "Vào hội Bài Chòi" : "Chơi với bạn bè"}</h2>
      {screen === "choose" ? (
        <>
          <p>Chọn cách trải nghiệm. Chơi một mình không cần đăng nhập.</p>
          <div className="mode-cards">
            <button
              onClick={() => {
                void trackExperience("experience_start", { mode: "single" });
                setJourney("single");
                setScreen("tutorial");
              }}
            >
              <span className="mode-icon">◈</span>
              <strong>CHƠI NGAY</strong>
              <span>
                Khám phá hội, nghe hô thai và thử tài. Không cần đăng nhập.
              </span>
              <b>Vào hội →</b>
            </button>
            <button
              onClick={() => {
                void trackExperience("experience_start", {
                  mode: "multiplayer",
                });
                setJourney("multiplayer");
                setScreen("tutorial");
              }}
            >
              <span className="mode-icon">♧</span>
              <strong>CHƠI VỚI BẠN BÈ</strong>
              <span>
                Tạo phòng riêng hoặc tham gia bằng link mời. Cùng vui một hội.
              </span>
              <b>Kết nối bạn bè →</b>
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="mp-setup">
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
              <button onClick={() => setScreen("single-setup")}>
                Chỉnh nhân vật
              </button>
            </div>
          </div>
          {error && <p role="alert">{error}</p>}
          <p>
            Phòng tối đa 9 chỗ. Chủ phòng chọn số bot; micro mặc định tắt.
          </p>
        </>
      )}
    </section>
  );
}

export function ExperienceGateway(props:React.ComponentProps<typeof Gateway>){return <GamePanels><Gateway {...props}/></GamePanels>;}
