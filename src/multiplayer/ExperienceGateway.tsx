import {useDialogFocus} from "../utils/useDialogFocus.ts";
import { OnlineGameHud } from "./OnlineGameHud.tsx";
import { GamePanels, useGamePanel, PanelSurface, useActiveGamePanel } from "./GamePanels.tsx";
import { Users, Mic, MicOff, Volume2, VolumeX, X, Copy, Share2, Bot, UserRound, Check, LockKeyhole, UserX } from "lucide-react";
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
    displayName?:string,
  ) => React.ReactNode;
}) {
  const activePanel = useActiveGamePanel();
  const [roomOpen,setRoomOpen] = useGamePanel("room");
  const invited =
    window.location.pathname.match(/^\/room\/([A-Za-z0-9_-]{12})\/?$/)?.[1] ||
    "";
  const [screen, setScreen] = useState<
      "choose" | "solo" | "room" | "single-setup" | "tutorial"
    >("choose"),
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
  const accessDialog=useRef<HTMLElement>(null);
  const [unlocked,setUnlocked]=useState(false),[accessOpen,setAccessOpen]=useState(false),[accessCode,setAccessCode]=useState(''),[accessError,setAccessError]=useState('');
  useDialogFocus(accessOpen,accessDialog,()=>{if(!busy){setAccessOpen(false);setAccessCode('');}});
  useEffect(()=>{let active=true;void fetch('/api/multiplayer/access',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(v=>{if(!active)return;setUnlocked(v?.authorized===true);if(invited){if(v?.authorized)setScreen('tutorial');else setAccessOpen(true);}}).catch(()=>{if(active&&invited)setAccessOpen(true);});return()=>{active=false;};},[]);
  function beginMultiplayer(){setJourney('multiplayer');if(unlocked)setScreen('tutorial');else {setAccessError('');setAccessOpen(true);}}
  async function unlock(){setBusy(true);setAccessError('');try{const r=await fetch('/api/multiplayer/access',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:accessCode})});const v=await r.json();if(!r.ok)throw Error(v.message||'Mã truy cập không hợp lệ.');setAccessCode('');setUnlocked(true);setAccessOpen(false);setJourney('multiplayer');setScreen('tutorial');}catch(e){setAccessError((e as Error).message);}finally{setBusy(false);}}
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
    if (!unlocked || !id || id.length !== 12) return;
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
  }, [id,unlocked]);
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
  useEffect(()=>{void trackExperience("game_open",{once:"game-section"});},[]);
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
    ).catch(error=>{ if(create) void trackExperience("room_create_failed",{map:mode,mode:"multiplayer"}); throw error; });
    try {
      localStorage.setItem(
        "choioi-avatar-v1",
        JSON.stringify({ name: displayName, avatar }),
      );
    } catch {setError("Đã ngắt kết nối trên máy này; chưa xác nhận cập nhật phòng. Slot sẽ hết hạn theo thời gian giữ chỗ.");}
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
    client.current = new RoomClient(v, setView, setError, (error) => {
      if((error as any)?.code==="MULTIPLAYER_ACCESS_REQUIRED"){setUnlocked(false);setAccessOpen(true);setAccessError("Quyền truy cập đã hết hạn hoặc bị thu hồi.");setScreen("choose");}else setScreen("room");
      voice.current?.dispose();
      voice.current = null;
      client.current = null;
      setView(null);
      setVoiceState(initialVoice);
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
  async function leave(destination: "choose"|"room" = "choose") {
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
    setScreen(destination);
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
        },name)}
      </>
    );
  if (view && client.current) {
    const me = view.members.find((m) => m.id === view.selfId),
      host = view.hostId === view.selfId,
      game = view.game,
      hand = game.hands[view.selfId],
      link = window.location.origin + "/room/" + view.id;
    return (
      <div className="mp-world" data-game-root>
        {render({ view, client: client.current, leaveRoom:()=>{if(!host||window.confirm("Rời phòng? Quyền chủ phòng sẽ chuyển cho người còn lại."))void leave("room");} }, avatar, ()=>{if(window.confirm("Rời trải nghiệm và ngắt kết nối phòng?"))void leave();},name)}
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
              {m.ready&&<Check size={15}/>}{host&&!m.bot&&m.id!==view.selfId&&<button aria-label={"Mời "+m.name+" ra khỏi phòng"} onClick={()=>{if(window.confirm("Mời người chơi này ra khỏi phòng?"))void action("kick",{memberId:m.id});}}><UserX size={16}/></button>}
              {!m.bot&&m.id!==view.selfId&&<button aria-label={(muted.includes(m.id)?"Bật nghe ":"Tắt nghe ")+m.name} onClick={()=>{const next=!muted.includes(m.id);setMuted(old=>next?[...old,m.id]:old.filter(id=>id!==m.id));voice.current?.muteParticipant(m.id,next);}}>{muted.includes(m.id)?<VolumeX size={15}/>:<Volume2 size={15}/>}</button>}
            </li>)}
          </ol>
          {host&&game.status==="lobby"&&<div className="mp-bots"><span>Bot · {9-view.members.length} chỗ trống</span><button disabled={busy||!view.members.some(m=>m.bot)} aria-label="Bớt bot" onClick={()=>void action("bots",{count:view.members.filter(m=>m.bot).length-1})}>−</button><output>{view.members.filter(m=>m.bot).length}</output><button disabled={busy||view.members.length>=9} aria-label="Thêm bot" onClick={()=>void action("bots",{count:view.members.filter(m=>m.bot).length+1})}>+</button></div>}
          <div className="mp-buttons">
            {game.status === "lobby" && (
              <button
                disabled={busy}
                onClick={() => void run(async()=>{if(me?.ready){await client.current?.action("ready",{ready:false});return;}let ok=false;try{ok=!!await client.current?.unlockAudio?.();}catch{}await client.current?.action("ready",{ready:true,audioUnlocked:ok});if(!ok&&client.current){client.current.audioNeedsRetry=true;client.current.audioStatus="Máy này chưa mở được âm thanh. Dùng Thử lại âm thanh; ván vẫn tiếp tục.";}})}
              >
                {me?.ready ? "Hủy sẵn sàng" : "Sẵn sàng"}
              </button>
            )}
            {game.status==='lobby'&&<p>Mọi người sẵn sàng, vào chòi và mở được âm thanh thì ván tự bắt đầu.</p>}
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
                <button disabled={!game.rewarded&&game.winners.length>0} onClick={() => void action("again")}>Ván mới</button>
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
          <small>Độ trễ phòng: {Math.round(client.current.roundTripMs)} ms</small>
          <p role="status">
            {error ||
              notice ||
              {
                lobby: "Đủ người sẵn sàng thì ván tự bắt đầu.",
                playing:
                  game.call?.phase === "chant"
                    ? "Đang nghe hô thai…"
                    : game.call?.phase === "claim"
                      ? "Đối chiếu thẻ và báo trúng trong 15 giây."
                      : "Đang chuẩn bị lượt hô tiếp theo.",
                finished: game.winners.length
                  ? "Tới: " +
                    game.winners
                      .map((id) => view.members.find((m) => m.id === id)?.name)
                      .join(", ")
                  : "Đã hết lượt gọi.",
              }[game.status]}
          </p>
          {game.call?.phase === "chant" && client.current.audioNeedsRetry && (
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
        <OnlineGameHud online={{view,client:client.current}} busy={busy} action={action}/>

      </div>
    );
  }
  return (
    <section className="mp-gateway">
      {accessOpen&&<div className="mp-access-backdrop"><section ref={accessDialog} className="mp-access-dialog" role="dialog" aria-modal="true" aria-label="Mở khóa chơi cùng bạn bè"><h2>Mở khóa chơi cùng bạn bè</h2><label>Mã truy cập<input autoFocus type="password" inputMode="numeric" autoComplete="off" maxLength={6} value={accessCode} onChange={e=>setAccessCode(e.target.value.replace(/[^0-9]/g,''))} onKeyDown={e=>{if(e.key==='Enter'&&accessCode.length===6&&!busy)void unlock();if(e.key==='Escape')setAccessOpen(false);}}/></label>{accessError&&<p role="alert">{accessError}</p>}<div><button disabled={busy||accessCode.length!==6} onClick={()=>void unlock()}>{busy?'Đang kiểm tra…':'Xác nhận'}</button><button disabled={busy} onClick={()=>{setAccessOpen(false);setAccessCode('');}}>Quay lại</button></div></section></div>}
      <small>Chế độ thử nghiệm có giới hạn truy cập</small>
      <h2>{screen === "choose" ? "Vào hội Bài Chòi" : "Chơi với bạn bè"}</h2>
      {screen === "choose" ? (
        <>
          <p className="mode-intro">Chọn cách vào hội.</p>
          <div className="mode-cards">
            <button
              onClick={() => {
                void trackExperience("experience_start", { mode: "single" });
                setJourney("single");
                setScreen("tutorial");
              }}
            >
              <UserRound className="mode-icon" size={26} aria-hidden="true"/>
              <strong>Chơi ngay</strong>
              <span>
                Khám phá hội, không cần đăng nhập.
              </span>
              
            </button>
            <button
              onClick={() => {
                void trackExperience("experience_start", {
                  mode: "multiplayer",
                });
                beginMultiplayer();
              }}
            >
              <Users className="mode-icon" size={26} aria-hidden="true"/>
              <strong>Chơi với bạn bè {!unlocked&&<LockKeyhole size={16}/>}</strong>
              <span>
                {unlocked?"Tạo phòng hoặc tham gia bằng link mời.":"Chưa mở khóa · Nhập mã truy cập"}
              </span>
              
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
