import {beginGame,beginNextCall,automaticGame} from "./multiplayerGame.ts";
import {installMultiplayerAccess} from "./multiplayerAccess.ts";
import crypto from "node:crypto";
import type { Express, Request, RequestHandler } from "express";
import {
  AccessToken,
  TrackSource,
  RoomServiceClient,
} from "livekit-server-sdk";
import type { SecurityStore } from "./adminAccounts.ts";
import {
  digestToken,
  validRequestOrigin,
  clientAddress,
} from "./adminSecurity.ts";
import {
  deckFromResources,
  plaquesFromResources,
} from "../src/components/simulator/BaiChoiGameEngine.ts";
import {
  REQUIRED_PLAYERS,
  FLAG_DELIVERY_MS,
  GRACE_MS,
  defaultAvatar,
  cleanAvatar,
  cleanName,
  emptyGame,
  idlePose,
  seatPoses,
  type RoomState,
  type RoomView,
  type Member,
} from "../src/multiplayer/protocol.ts";
const cookieName = "choioi_player",
  SESSION_MS = 8 * 3600000,
  TTL = 2 * 3600000;
const error = (status: number, message: string) =>
  Object.assign(Error(message), { status });
const shuffle = <T>(v: T[]) => {
  const a = [...v];
  for (let i = a.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
/** Validate occupied slots; empty seats stay empty. Bots are host-managed only. */
export function validateSlots(room: RoomState, _now: number) {
  if (room.members.length > REQUIRED_PLAYERS ||
      new Set(room.members.map(m => m.seat)).size !== room.members.length ||
      new Set(room.members.map(m => m.id)).size !== room.members.length ||
      room.members.some(m => !Number.isInteger(m.seat) || m.seat < 0 || m.seat >= REQUIRED_PLAYERS))
    throw Error("Invalid slot state");
}
export function settleRoom(room: RoomState, now: number) {
  // Seats survive the grace interval; a deterministic successor prevents two hosts.
  const departed = room.members.filter(
    (m) => !m.bot && now - m.lastSeen > GRACE_MS,
  );
  for (const member of departed) {
    if (room.game.status === "lobby") {
      room.members = room.members.filter((m) => m.id !== member.id);
    } else {
      // Keep identity and dealt hand reserved for reconnect; never spawn a bot.
      member.ready = false;
      member.departed = true;
    }
  }
  const humans = room.members
    .filter((m) => !m.bot && !m.departed && now - m.lastSeen <= GRACE_MS)
    .sort((a, b) => a.seat - b.seat);
  if (!humans.length) {
    room.closed = true;
    return;
  }
  if (!humans.some((m) => m.id === room.hostId)) room.hostId = humans[0].id;
  validateSlots(room, now);
  const game = room.game,
    call = game.call;
  if(game.status==='finished'&&game.winners.length&&!game.rewarded&&now>=(game.nextAt||0)){game.rewarded=true;game.announced=[...new Set([...(game.announced||[]),...game.winners])];}
  if (game.status !== "playing" || !call) return;
  if(!call.id){Object.assign(call,{id:crypto.randomUUID(),phase:"preparing",ready:[],blocked:[],acks:[],claims:[],startedAt:0,duration:0});}
  const activeIds=new Set(humans.map(m=>m.id));
  if(call.phase==="preparing" && call.duration && humans.every(m=>call.ready?.includes(m.id))){call.phase="chant";call.startedAt=now+4000+(call.prelude?.duration||0)*1000;}
  if(call.blocked)call.blocked=call.blocked.filter(id=>activeIds.has(id));

  if (
    call.phase === "chant" && now >= call.startedAt + (call.duration || 0)*1000 &&
    humans.every((m) => call.acks.includes(m.id))
  ) {
    call.phase = "claim";
    call.claimUntil = now + 15000;
  }
  if (call.phase === "claim" && now >= call.claimUntil) {
    const eligible = (m: Member) => {
      const hand = game.hands[m.id];
      return (
        hand &&
        hand.ids.includes(call.card.id) &&
        !hand.matched.includes(call.card.id)
      );
    };
    const humans = room.members.filter(
      (m) => !m.bot && call.claims.includes(m.id) && eligible(m),
    );
    // Preserve the existing introductory engine's two-mark NPC pacing; humans must claim their own card.
    const bots = room.members
      .filter((m) => m.bot && eligible(m))
      .sort(
        (a, b) =>
          game.hands[b.id].matched.length - game.hands[a.id].matched.length ||
          a.seat - b.seat,
      )
      .slice(0, Math.max(0, 2 - humans.length));
    const recipients=[...humans,...bots].sort((a,b)=>a.seat-b.seat);
    game.flagAwards??=[];
    recipients.forEach((m,index)=>{game.hands[m.id].matched.push(call.card.id);game.flagAwards!.push({memberId:m.id,count:game.hands[m.id].matched.length,at:now+index*FLAG_DELIVERY_MS});});
    call.phase = "resolved";
    // Same queued Hiệu flag delivery as solo: allow travel out, hand-over and return.
    game.nextAt = now + 1200 + FLAG_DELIVERY_MS * (humans.length + bots.length);
    game.winners = room.members
      .filter((m) => game.hands[m.id]?.matched.length === 3)
      .sort((a, b) => Number(a.bot) - Number(b.bot) || a.seat - b.seat)
      .slice(0, 1)
      .map((m) => m.id);
    if (game.winners.length || game.cursor >= game.order.length)
      game.status = "finished";
  }
}
export function roomView(
  room: RoomState,
  selfId: string,
  now: number,
): RoomView {
  const { deck, plaques, ...safe } = structuredClone(room);
  const { order, ...game } = safe.game;
  game.scores=Object.fromEntries(Object.entries(game.hands).map(([id,h])=>[id,h.matched.length]));
  game.hands=game.hands[selfId]?{[selfId]:game.hands[selfId]}:{};
  safe.members=safe.members.map(({accessCodeId,accessSessionId,...member})=>member);
  delete safe.banned;delete safe.mediaRemovals;
  if (game.call) {
    game.call.card = {
      ...game.call.card,
      calls: undefined,
      verse: "",
      meaning: "",
    };
  }
  return {
    ...safe,
    selfId,
    serverNow: now,
    cards: deck.map(({ id, name, imageUrl, handImageUrl, isDemo }) => ({
      id,
      name,
      imageUrl,
      handImageUrl,
      isDemo,
    })),
    game,
  };
}
export function installMultiplayer(
  app: Express,
  db: SecurityStore,
  {
    secure = true,
    enabled = true,
    clock = Date.now,
    cleanup,
    voiceAdmin,
    durationForAudio,
    accessSecret,
    adminAuth,
  }: {
    secure?: boolean;
    accessSecret?: string;
    adminAuth?: RequestHandler;
    enabled?: boolean;
    clock?: () => number;
    durationForAudio?: (id:string, revision?:number)=>number|undefined;
    cleanup?: () => Promise<unknown>;
    voiceAdmin?: () => {
      removeParticipant: (room: string, id: string, options?: {revokeTokenTs:bigint}) => Promise<unknown>;
      deleteRoom: (room: string) => Promise<unknown>;
    } | null;
  } = {},
) {
  const voiceService = () => {
    if (voiceAdmin) return voiceAdmin();
    const {
      LIVEKIT_URL: url,
      LIVEKIT_API_KEY: key,
      LIVEKIT_API_SECRET: secret,
    } = process.env;
    return url && key && secret
      ? new RoomServiceClient(url.replace(/^ws/, "http"), key, secret)
      : null;
  };
  const wrap =
    (fn: any): RequestHandler =>
    (q, r, n) => {
      Promise.resolve(fn(q, r)).catch((e) => {
        if (e.status) r.status(e.status).json({ message: e.message });
        else if (e.message && /Tên |Ngoại hình|Nhập tên/.test(e.message))
          r.status(400).json({ message: e.message });
        else n(e);
      });
    };
  async function limit(key: string, count: number, windowMs = 60000) {
    for (let i = 0; i < 10; i++) {
      const old = await db.get("mp-limit:" + key),
        now = clock(),
        v = old && old.until > now ? old : { count: 0, until: now + windowMs };
      if (v.count >= count)
        throw error(429, "Thao tác quá nhanh. Hãy chờ một chút.");
      if (
        await db.compareAndSet("mp-limit:" + key, old, {
          count: v.count + 1,
          until: v.until,
        })
      )
        return;
    }
    throw error(503, "Máy chủ đang bận.");
  }
  async function player(q: Request, r: any, create = false) {
    const token = q.headers.cookie?.match(
      /(?:^|;\s*)choioi_player=([a-f0-9]{64})(?:;|$)/,
    )?.[1];
    if (token) {
      const s = await db.get("mp-session:" + digestToken(token));
      if (s && s.expires > clock()) return s.id as string;
    }
    if (!create)
      throw error(401, "Phiên người chơi hết hạn. Hãy vào lại phòng.");
    await limit("session:" + digestToken(clientAddress(q)), 20);
    const next = crypto.randomBytes(32).toString("hex"),
      id = crypto.randomUUID();
    await db.put("mp-session:" + digestToken(next), {
      id,
      expires: clock() + SESSION_MS,
    });
    r.cookie(cookieName, next, {
      httpOnly: true,
      secure,
      sameSite: "strict",
      maxAge: SESSION_MS,
      path: "/",
    });
    return id;
  }
  const validId = (id: string) => {
    if (!/^[A-Za-z0-9_-]{12}$/.test(id))
      throw error(404, "Không tìm thấy phòng.");
    return id;
  };
  async function read(id: string) {
    const room = (await db.get("mp-room:" + validId(id))) as RoomState | null;
    if (!room) throw error(404, "Không tìm thấy phòng.");
    if (room.expiresAt < clock()) throw error(410, "Phòng đã hết hạn.");
    if (room.closed) throw error(410, "Phòng đã đóng.");
    return room;
  }
  const presenceKey = (roomId: string, playerId: string) =>
    "mp-presence:" + roomId + ":" + playerId;
  async function presence(room: RoomState) {
    const humans = room.members.filter((m) => !m.bot && !m.departed),
      keys = humans.map((m) => presenceKey(room.id, m.id));
    const bulk = (db as any).getMany;
    const values = bulk
      ? await bulk.call(db, keys)
      : await Promise.all(keys.map((k) => db.get(k)));
    humans.forEach((m, i) => {
      const value = values[i];
      if (value) {
        m.lastSeen = value.lastSeen;
        if (room.game.status === "lobby" && !m.ready) m.pose = value.pose;
      }
    });
  }
  async function touch(roomId: string, member: Member, pose?: Member["pose"]) {
    const key = presenceKey(roomId, member.id);
    for (let i = 0; i < 10; i++) {
      const old = await db.get(key);
      if (!pose && old && clock() - old.lastSeen < 5000) return;
      const value = {
        lastSeen: clock(),
        pose: pose || old?.pose || member.pose,
        poseAt: pose ? clock() : old?.poseAt || old?.lastSeen || clock(),
        expiresAt: clock() + TTL,
      };
      if (await db.compareAndSet(key, old, value)) return;
    }
    throw error(409, "Heartbeat đang cập nhật. Hãy thử lại.");
  }
  const structure = (room: RoomState) =>
    JSON.stringify({
      game: room.game,
      closed: room.closed,
      hostId: room.hostId,
      members: room.members.map(({ pose, lastSeen, poseAt, ...m }) => m),
    });
  async function flushMediaRemovals(id:string){
    const room=await db.get('mp-room:'+id);const pending=room?.mediaRemovals||[];if(!pending.length)return;
    const service=voiceService();
    if(service)for(const entry of pending){if(room.members.some((m:any)=>m.id===entry.id&&!m.departed))continue;for(const identity of [entry.id,'pose-'+entry.id])try{await service.removeParticipant('choioi-'+id,identity,{revokeTokenTs:BigInt(Math.ceil(clock()/1000))});}catch(e){if((e as any).code!=='not_found'&&(e as any).status!==404)throw error(503,'Đã thu hồi slot; chưa xác nhận ngắt kết nối phía dịch vụ. Hãy thử lại.');}}
    for(let i=0;i<8;i++){const old=await db.get('mp-room:'+id);if(!old)return;const next=structuredClone(old);next.mediaRemovals=(next.mediaRemovals||[]).filter((x:any)=>!pending.some((p:any)=>p.id===x.id&&p.at===x.at));next.revision++;if(await db.compareAndSet('mp-room:'+id,old,next))return;}
  }
  async function change(
    id: string,
    fn: (room: RoomState, now: number) => void,
    readOnly = false,
  ) {
    for (let i = 0; i < 16; i++) {
      const old = await read(id),
        room = structuredClone(old),
        now = clock();
      await presence(room);
      settleRoom(room, now);
      fn(room, now);
      automaticGame(room,now,durationForAudio);
      if (readOnly && structure(room) === structure(old)) {try{await flushMediaRemovals(id);}catch{}return room;}
      room.revision++;
      const removed=old.members.filter(m=>!m.bot&&!m.departed&&!room.members.some(n=>n.id===m.id&&!n.bot&&!n.departed));
      room.mediaRemovals=[...(room.mediaRemovals||[]),...removed.map(m=>({id:m.id,at:now}))];
      if (await db.compareAndSet("mp-room:" + id, old, room)) {
        await flushMediaRemovals(id);
        return room;
      }
    }
    throw error(409, "Có cập nhật đồng thời. Hãy thử lại.");
  }
  const access = installMultiplayerAccess(app,db,{secret:accessSecret,secure,clock,auth:adminAuth,onRevoke:async(codeId)=>{
    for(const roomId of await access.links(codeId)){
      try{await change(roomId,(room,now)=>{room.members=room.members.filter(m=>m.accessCodeId!==codeId);settleRoom(room,now);});}catch(e){if(![404,410].includes((e as any).status))throw e;}
      await flushMediaRemovals(roomId);
    }
  }});
  app.use("/api/multiplayer", (q, r, n) => {
    r.setHeader("Cache-Control", "no-store");
    if (!enabled)
      return void r.status(503).json({
        code: "MULTIPLAYER_DISABLED",
        message: "Phòng online chưa được bật trên máy chủ này.",
      });
    if (!validRequestOrigin(q))
      return void r
        .status(403)
        .json({ message: "Nguồn yêu cầu không hợp lệ." });
    n();
  });
  app.use("/api/multiplayer", (q,r,n)=>{if(q.path==="/cleanup"&&process.env.CRON_SECRET&&q.headers.authorization==="Bearer "+process.env.CRON_SECRET)return n();return access.guard(q,r,n);});
  app.post(
    "/api/multiplayer/rooms",
    wrap(async (q: any, r: any) => {
      const id = await player(q, r, true);
      const name = cleanName(q.body?.name),
        displayName = cleanName(q.body?.displayName),
        avatar = cleanAvatar(q.body?.avatar),
        mode = q.body?.mode;
      if (!["hoi_an", "binh_dinh"].includes(mode))
        throw error(400, "Chọn map hợp lệ.");
      const requestId = q.body?.createRequestId;
      if (
        requestId !== undefined &&
        !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(
          requestId,
        )
      )
        throw error(400, "Mã yêu cầu tạo phòng không hợp lệ.");
      const roomId = requestId
        ? crypto
            .createHash("sha256")
            .update(id + ":" + requestId)
            .digest("base64url")
            .slice(0, 12)
        : crypto.randomBytes(9).toString("base64url");
      const replay = async () => {
        const existing = await read(roomId);
        const member = existing.members.find((m) => m.id === id && !m.bot && !m.departed);
        if (
          existing.hostId !== id ||
          !member ||
          existing.name !== name ||
          existing.mode !== mode ||
          member.name !== displayName ||
          JSON.stringify(member.avatar) !== JSON.stringify(avatar)
        )
          throw error(
            409,
            "Yêu cầu tạo phòng đã được dùng. Hãy trở lại phòng đã tạo.",
          );
        await touch(roomId, member);
        await access.bind(member.accessCodeId||q.multiplayerAccess.codeId,roomId);
        return roomView(existing, id, clock());
      };
      if (requestId && (await db.get("mp-room:" + roomId))) {
        r.json(await replay());
        return;
      }
      await limit("create:" + id, 5, 3600000);
      const resources = (await db.get("game-resources")) || [],
        cards = deckFromResources(resources, mode),
        official = cards.filter((c) => !c.isDemo),
        deck = official.length >= 3 ? official : cards.filter((c) => c.isDemo);
      if (deck.length < 3)
        throw error(
          503,
          "Map chưa đủ 3 quân có audio đã xuất bản. Phòng online không dùng lời hô giả.",
        );
      const plaques = plaquesFromResources(resources, mode, deck);
      if (mode === "binh_dinh" && official.length >= 3 && !plaques.length)
        throw error(
          503,
          "Bình Định chưa đủ thẻ lớn có liên kết 3 quân đã xuất bản.",
        );
      const now = clock(),
        room: RoomState = {
          id: roomId,
          name,
          mode,
          hostId: id,
          createdAt: now,
          expiresAt: now + TTL,
          revision: 0,
          closed: false,
          deck,
          plaques,
          members: [
            {
              id,
              accessCodeId:q.multiplayerAccess.codeId,
              accessSessionId:q.multiplayerAccess.sid,
              name: displayName,
              avatar,
              bot: false,
              ready: false,
              seat: 0,
              lastSeen: now,
              pose: idlePose(0),
            },
          ],
          game: emptyGame(),
        };
      validateSlots(room, now);
      if (!(await db.compareAndSet("mp-room:" + roomId, null, room))) {
        if (requestId) {
          r.json(await replay());
          return;
        }
        throw error(409, "Mã phòng bị trùng. Hãy tạo lại.");
      }
      await touch(roomId, room.members.find((m) => m.id === id)!);
      await access.bind(q.multiplayerAccess.codeId,roomId);
      r.status(201).json(roomView(room, id, now));
    }),
  );
  app.get(
    "/api/multiplayer/rooms/:id/info",
    wrap(async (q: any, r: any) => {
      await limit("info:" + digestToken(clientAddress(q)), 60);
      const room = await read(q.params.id);
      r.json({
        id: room.id,
        name: room.name,
        mode: room.mode,
        humans: room.members.filter((m) => !m.bot).length,
        capacity: REQUIRED_PLAYERS,
        status: room.game.status,
      });
    }),
  );
  app.post(
    "/api/multiplayer/rooms/:id/join",
    wrap(async (q: any, r: any) => {
      const id = await player(q, r, true);
      await limit("join:" + id, 20);
      const name = cleanName(q.body?.displayName),
        avatar = cleanAvatar(q.body?.avatar);
      const room = await change(q.params.id, (room, now) => {
        if (room.closed) throw error(410, "Phòng đã đóng.");
        if(room.banned?.includes(id)||room.banned?.includes(q.multiplayerAccess.sid))throw error(403,"Bạn đã được mời ra khỏi phòng này.");
        const old = room.members.find((m) => m.id === id);
        if (old) {
          old.lastSeen = now;
          old.bot = false;
          old.departed = false;
          old.name = name;
          old.accessCodeId=q.multiplayerAccess.codeId;old.accessSessionId=q.multiplayerAccess.sid;
          if (room.game.call && !["resolved"].includes(room.game.call.phase)) {
            Object.assign(room.game.call,{id:crypto.randomUUID(),phase:"preparing",preparingSince:now,startedAt:0,ready:[],blocked:[],acks:[],claims:[],scheduleConfirmed:undefined,claimUntil:0});
          }
          return;
        }
        if (room.game.status === "finished")
          throw error(409, "Ván đã kết thúc. Chờ chủ phòng mở ván mới.");
        if (room.game.status !== "lobby") throw error(409, "Ván đang diễn ra; chỉ người cũ được kết nối lại.");
        const seat = Array.from({length: REQUIRED_PLAYERS}, (_, i) => i)
          .find(i => !room.members.some(m => m.seat === i));
        if (seat === undefined) throw error(409, "Phòng đã đầy. Chủ phòng có thể bớt bot trước khi mời thêm người.");
        room.members.push({id, accessCodeId:q.multiplayerAccess.codeId,accessSessionId:q.multiplayerAccess.sid,name, avatar, bot: false, ready: false, seat, lastSeen: now, pose: idlePose(seat)});
        room.members.sort((a, b) => a.seat - b.seat);
      });
      await access.bind(q.multiplayerAccess.codeId,room.id);
      const joined = room.members.find((m) => m.id === id)!;
      await touch(room.id, joined, joined.pose);
      r.json(roomView(room, id, clock()));
    }),
  );
  app.get(
    "/api/multiplayer/rooms/:id",
    wrap(async (q: any, r: any) => {
      const id = await player(q, r);
      await limit("poll:" + id, 300);
      const initial = await read(q.params.id);
      const own = initial.members.find((m) => m.id === id && !m.bot && !m.departed);
      if (!own) throw error(403, "Bạn không thuộc phòng.");
      await touch(initial.id, own);
      const room = await change(
        q.params.id,
        (room, now) => {
          const member = room.members.find((m) => m.id === id && !m.bot && !m.departed);
          if (!member)
            throw error(
              403,
              "Bạn không thuộc phòng hoặc đã hết thời gian giữ chỗ.",
            );
          member.lastSeen = now;
        },
        true,
      );
      const view = roomView(room, id, clock());
      if (q.query.cards === "0") view.cards = [];
      r.json(view);
    }),
  );
  app.post(
    "/api/multiplayer/rooms/:id/action",
    wrap(async (q: any, r: any) => {
      const id = await player(q, r);
      await limit("action:" + id, 90);
      const action = q.body?.type;
      const initial = await read(q.params.id),
        active = initial.members.find((m) => m.id === id && !m.bot && !m.departed);
      if (active) await touch(initial.id, active);
      const room = await change(q.params.id, (room, now) => {
        const me = room.members.find((m) => m.id === id && !m.bot && !m.departed);
        if (!me) throw error(403, "Bạn không thuộc phòng.");
        me.lastSeen = now;
        const host = () => {
          if (room.hostId !== id)
            throw error(403, "Chỉ chủ phòng được thực hiện thao tác này.");
        };
        if(action==="kick"){
          host();const target=room.members.find(m=>m.id===q.body.memberId&&!m.bot&&m.id!==id);
          if(!target){if(room.banned?.includes(q.body.memberId))return;throw error(400,"Chọn người chơi khác để mời ra.");}
          room.banned=[...new Set([...(room.banned||[]),target.id,...(target.accessSessionId?[target.accessSessionId]:[])])];
          room.members=room.members.filter(m=>m.id!==target.id);settleRoom(room,now);return;
        }
        if (action === "bots") {
          host();
          if (room.game.status !== "lobby") throw error(409, "Chỉ chỉnh bot trước ván.");
          const count = q.body.count, humans = room.members.filter(m => !m.bot);
          if (!Number.isInteger(count) || count < 0 || count > REQUIRED_PLAYERS - humans.length)
            throw error(400, "Số bot vượt số chỗ trống.");
          const bots = room.members.filter(m => m.bot).sort((a,b) => a.seat-b.seat).slice(0,count);
          room.members = [...humans, ...bots];
          for (let seat=0; room.members.filter(m=>m.bot).length<count; seat++) {
            if (room.members.some(m=>m.seat===seat)) continue;
            room.members.push({id:"bot-"+seat, name:"Bạn hội "+(seat+1), seat, bot:true, ready:true,
              lastSeen:now, avatar:{...defaultAvatar,gender:seat%2?"female":"male"},pose:seatPoses[seat]});
          }
          room.members.sort((a,b)=>a.seat-b.seat);
          return;
        }
        if (action === "ready") {
          if (room.game.status !== "lobby") throw error(409, "Ván đã bắt đầu.");
          me.ready = q.body.ready === true;
          me.audioUnlocked=me.ready&&q.body.audioUnlocked===true;
          if(me.ready){me.standingPose={...me.pose};me.pose={...seatPoses[me.seat],seq:me.pose.seq+1};}else me.pose={...(me.standingPose||idlePose(me.seat)),seq:me.pose.seq+1};
          return;
        }
        if (action === "leave") {
          if (room.game.status === "lobby")
            room.members = room.members.filter((m) => m.id !== id);
          else {
            me.lastSeen = 0;
            me.departed = true;
          }
          settleRoom(room, now);
          return;
        }
        if (action === "close") {
          host();
          room.closed = true;
          return;
        }
        if (action === "seat") {
          host();
          if (room.game.status !== "lobby")
            throw error(409, "Chỉ đổi chỗ trước ván.");
          const target = room.members.find((m) => m.id === q.body.memberId),
            other = room.members.find((m) => m.seat === q.body.seat);
          if (!target || !Number.isInteger(q.body.seat) || q.body.seat < 0 || q.body.seat >= REQUIRED_PLAYERS)
            throw error(400, "Chỗ không hợp lệ.");
          if (other) [target.seat, other.seat] = [other.seat, target.seat];
          else target.seat = q.body.seat;
          for (const member of [target, other])
            if (member?.bot) member.pose = seatPoses[member.seat];
          return;
        }
        if (action === "start") {
          host();if(room.game.status==='playing')return;
          validateSlots(room,now);beginGame(room,now);beginNextCall(room,now,durationForAudio);return;
        }
        const game = room.game;
        if(action==='next'){
          host();if(game.call?.phase==='preparing')return;
          if(game.status!=='playing'||(game.call&&game.call.phase!=='resolved')||now<(game.nextAt||0))throw error(409,'Chờ hết lời hô và cửa sổ báo trúng.');
          beginNextCall(room,now,durationForAudio);return;
        }
        if(action==='audio-scheduled'){
          const call=game.call;if(!call||call.id!==q.body.callId||call.phase!=='chant'||!call.scheduleConfirmed)throw error(409,'Lịch phát đã thay đổi.');
          const listeners=room.members.filter(m=>!m.bot&&!m.departed),complete=listeners.every(m=>call.scheduleConfirmed!.includes(m.id));
          call.scheduleConfirmed=[...new Set([...call.scheduleConfirmed,id])];
          if(!complete&&listeners.every(m=>call.scheduleConfirmed!.includes(m.id)))call.startedAt=now+4000+(call.prelude?.duration||0)*1000;
          return;
        }
        if (["audio-ready","audio-blocked"].includes(action)) {
          const call = game.call;
          if(call && (!call.duration || call.duration<=0))throw error(503,"Audio chưa có thông tin thời lượng. Hãy tạo phòng mới để nạp tài nguyên đã kiểm tra.");
          if (!call || q.body.callId !== call.id || !["preparing","chant"].includes(call.phase)) throw error(409,"Lượt nghe đã thay đổi.");
          if (action === "audio-blocked") {
            if (call.phase === "chant") {call.id=crypto.randomUUID();call.phase="preparing";call.preparingSince=now;call.startedAt=0;call.ready=[];call.acks=[];call.claims=[];call.scheduleConfirmed=undefined;}
            call.blocked=[...new Set([...(call.blocked||[]),id])];
            call.ready=(call.ready||[]).filter(p=>p!==id);
          } else {
            if(q.body.scheduleHandshake===true&&!call.scheduleConfirmed)call.scheduleConfirmed=[];
            call.preparingSince=now;game.audioError=undefined;
            call.blocked=(call.blocked||[]).filter(p=>p!==id);
            call.ready=[...new Set([...(call.ready||[]),id])];
            const listeners=room.members.filter(m=>!m.bot&&!m.departed);
            if (call.phase==="preparing" && listeners.every(m=>call.ready!.includes(m.id))) {call.phase="chant";call.startedAt=now+4000+(call.prelude?.duration||0)*1000;}
          }
          return;
        }
        if (action === "ack") {
          if (game.call?.phase !== "chant" || (game.call.scheduleConfirmed&&room.members.some(m=>!m.bot&&!m.departed&&!game.call!.scheduleConfirmed!.includes(m.id))) || q.body.callId !== game.call.id || now < game.call.startedAt + (game.call.duration || 0)*1000)
            throw error(409, "Chưa kết thúc lượt hô.");
          if (!game.call.acks.includes(id)) game.call.acks.push(id);
          settleRoom(room, now);
          return;
        }
        if (action === "stand") {
          if(game.status!=="finished")throw error(409,"Chờ kết thúc ván trước khi đứng dậy.");
          me.pose={...(me.standingPose||idlePose(me.seat)),action:"idle"};return;
        }
        if (action === "toi") {
          if (game.status!=="finished" || !game.winners.includes(id) || game.hands[id]?.matched.length!==3) throw error(409,"Chưa đủ điều kiện hô Tới.");
          game.announced=[...new Set([...(game.announced||[]),id])];return;
        }
        if (action === "claim") {
          const call = game.call,
            hand = game.hands[id];
          if (
            game.status !== "playing" ||
            !call ||
            call.phase !== "claim" ||
            !hand?.ids.includes(call.card.id)
          )
            throw error(
              409,
              "Chỉ báo trúng quân vừa gọi có trong thẻ của bạn.",
            );
          if (!call.claims.includes(id)) call.claims.push(id);
          return;
        }
        if (action === "reward") {
          host();
          if (game.status !== "finished")
            throw error(409, "Ván chưa kết thúc.");
          if(now<(game.nextAt||0))throw error(409,"Người Hiệu đang hoàn tất trao cờ.");
          game.rewarded = true;
          return;
        }
        if (action === "again") {
          host();
          if (game.status !== "finished")
            throw error(409, "Ván chưa kết thúc.");
          room.game = { ...emptyGame(), round: game.round };
          for (const m of room.members) {
            m.ready = m.bot;
            m.pose = idlePose(m.seat);
          }
          return;
        }
        throw error(400, "Thao tác không được hỗ trợ.");
      });
      if (action === "again")
        await Promise.all(
          room.members
            .filter((m) => !m.bot)
            .map((m) => touch(room.id, m, m.pose)),
        );
      if (action === "close") {
        const service = voiceService();
        if (service) {
          try {
            if (action === "close")
              await service.deleteRoom("choioi-" + room.id);
            else await service.removeParticipant("choioi-" + room.id, id);
          } catch {
            throw error(
              503,
              "Đã cập nhật phòng nhưng chưa xác nhận ngắt voice phía dịch vụ. Hãy thoát voice trên thiết bị.",
            );
          }
        }
      }
      r.json(roomView(room, id, clock()));
    }),
  );
  app.put(
    "/api/multiplayer/rooms/:id/pose",
    wrap(async (q: any, r: any) => {
      const id = await player(q, r);
      await limit("pose:" + id, 300);
      const room = await read(q.params.id),
        member = room.members.find((m) => m.id === id && !m.bot && !m.departed);
      if (!member) throw error(403, "Bạn không thuộc phòng.");
      if (room.game.status !== "lobby" || member.ready) {
        await touch(room.id, member);
        return r.json({ revision: room.revision });
      }
      const p = q.body;
      if (
        !p ||
        ![p.x, p.y, p.z, p.yaw, p.seq].every(Number.isFinite) ||
        !Number.isSafeInteger(p.seq) ||
        Math.abs(p.x) > 76 ||
        p.z < -50 ||
        p.z > (room.mode === "hoi_an" ? 21 : 45) ||
        p.y < 0 ||
        p.y > 4 ||
        Math.abs(p.yaw) > 100 ||
        !["idle", "walk", "sprint", "jump", "wave"].includes(p.action)
      )
        throw error(400, "Vị trí hoặc hoạt ảnh không hợp lệ.");
      const key = presenceKey(room.id, id);
      for (let i = 0; i < 10; i++) {
        const old = await db.get(key),
          previous = old?.pose || member.pose,
          now = clock();
        if (p.seq <= previous.seq) return r.json({ revision: room.revision });
        const dt = Math.min(
          2,
          Math.max(
            0.05,
            (now - (old?.poseAt || old?.lastSeen || member.lastSeen)) / 1000,
          ),
        );
        if (Math.hypot(p.x - previous.x, p.z - previous.z) > 12 * dt + 1)
          throw error(409, "Di chuyển vượt giới hạn. Đồng bộ lại vị trí.");
        const value = {
          lastSeen: now,
          poseAt: now,
          pose: {
            x: p.x,
            y: p.y,
            z: p.z,
            yaw: p.yaw,
            action: p.action,
            seq: p.seq,
          },
          expiresAt: now + TTL,
        };
        if (await db.compareAndSet(key, old, value))
          return r.json({ revision: room.revision });
      }
      throw error(409, "Vị trí đang cập nhật. Hãy thử lại.");
    }),
  );
  app.post(
    ["/api/multiplayer/rooms/:id/voice-token", "/api/multiplayer/rooms/:id/realtime-token"],
    wrap(async (q: any, r: any) => {
      const id = await player(q, r);
      await limit("voice:" + id, 10);
      const room = await read(q.params.id);
      await presence(room);
      if (
        !room.members.some(
          (m) => m.id === id && !m.bot && !m.departed && clock() - m.lastSeen < GRACE_MS,
        )
      )
        throw error(403, "Chỉ người đang ở phòng được dùng voice.");
      const {
        LIVEKIT_URL: url,
        LIVEKIT_API_KEY: apiKey,
        LIVEKIT_API_SECRET: secret,
      } = process.env;
      if (!url || !apiKey || !secret)
        throw error(
          503,
          "Voice chưa được cấu hình LiveKit trên máy chủ. Bạn vẫn có thể chơi.",
        );
      const currentGrant=await access.validate(q);
      const tokenSeconds=currentGrant?Math.min(120,Math.floor((currentGrant.exp-clock())/1000)):0;
      if(tokenSeconds<1)throw error(403,"Quyền truy cập đã hết hạn hoặc bị thu hồi.");
      const dataOnly = q.path.endsWith("/realtime-token");
      const token = new AccessToken(apiKey, secret, {
        identity: dataOnly ? "pose-" + id : id,
        ttl: tokenSeconds,
      });
      token.addGrant({
        roomJoin: true,
        room: "choioi-" + room.id,
        canSubscribe: true,
        // LiveKit needs a publisher connection for data-only participant discovery.
        // The motion client never requests or publishes media.
        canPublish: true,
        canPublishData: dataOnly,
        canPublishSources: [TrackSource.MICROPHONE],
      });
      r.json({ url, token: await token.toJwt() });
    }),
  );
  app.post(
    "/api/multiplayer/cleanup",
    wrap(async (q: any, r: any) => {
      const expected = process.env.CRON_SECRET,
        provided = q.headers.authorization;
      if (!expected || provided !== "Bearer " + expected)
        throw error(403, "Không có quyền dọn phòng.");
      if (!cleanup) throw error(503, "Chưa cấu hình tác vụ dọn phòng.");
      r.json({ success: true, result: await cleanup() });
    }),
  );
  app.use("/api/multiplayer", (_q, r) =>
    r.status(404).json({ message: "Không có thao tác phòng này." }),
  );
}
