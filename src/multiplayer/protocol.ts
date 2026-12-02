import type {
  BaiChoiCard,
  FestivalPlaque,
} from "../components/simulator/BaiChoiGameEngine.ts";
export const REQUIRED_PLAYERS = 9;
export const FLAG_DELIVERY_MS = 6000;
export const GRACE_MS = 45000;
export type MapMode = "hoi_an" | "binh_dinh";
export const shirtColors = [0xb98350, 0x43766d, 0x677d95, 0x8b8264] as const;
export const hairColors = [0x232323, 0x49362e, 0x67564a] as const;
export const pantsColors = [0x29282c, 0x363d42, 0x444133] as const;
export interface Avatar {
  hairStyle: "classic" | "short" | "bun";
  sleeves: "long" | "rolled";
  pants: number;
  accessory: "none" | "bag";
  expression: "neutral" | "happy" | "bright";
  gender: "male" | "female";
  shirt: number;
  hair: number;
  headscarf: boolean;
  longTunic: boolean;
}
export const defaultAvatar: Avatar = {
  hairStyle: "classic",
  sleeves: "long",
  pants: pantsColors[0],
  accessory: "none",
  expression: "neutral",
  gender: "male",
  shirt: shirtColors[0],
  hair: hairColors[0],
  headscarf: true,
  longTunic: false,
};
export function cleanAvatar(value: any): Avatar {
  if (
    !value ||
    !["classic", "short", "bun"].includes(value.hairStyle ?? "classic") ||
    !["long", "rolled"].includes(value.sleeves ?? "long") ||
    !pantsColors.includes(value.pants ?? pantsColors[0]) ||
    !["none", "bag"].includes(value.accessory ?? "none") ||
    !["neutral", "happy", "bright"].includes(value.expression ?? "neutral") ||
    !["male", "female"].includes(value.gender) ||
    !shirtColors.includes(value.shirt) ||
    !hairColors.includes(value.hair) ||
    typeof value.headscarf !== "boolean" ||
    typeof value.longTunic !== "boolean"
  )
    throw Error("Ngoại hình không hợp lệ.");
  return {
    hairStyle: value.hairStyle ?? "classic",
    sleeves: value.sleeves ?? "long",
    pants: value.pants ?? pantsColors[0],
    accessory: value.accessory ?? "none",
    expression: value.expression ?? "neutral",
    gender: value.gender,
    shirt: value.shirt,
    hair: value.hair,
    headscarf: value.headscarf,
    longTunic: value.longTunic,
  };
}
export function cleanName(value: unknown) {
  if (typeof value !== "string") throw Error("Nhập tên hiển thị.");
  const s = value.normalize("NFC").trim();
  if (
    s.length < 2 ||
    s.length > 24 ||
    !/^[\p{Script=Latin}\p{N} _.-]+$/u.test(s) ||
    /(admin|quantri|moderator|anhhieu|chihieu)/i.test(
      s
        .normalize("NFD")
        .replace(/\p{M}/gu, "")
        .replace(/[ _.-]/g, ""),
    )
  )
    throw Error("Tên 2–24 ký tự, không giả mạo quản trị hoặc người Hiệu.");
  return s;
}
export interface Pose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  action: "idle" | "walk" | "sprint" | "jump" | "wave" | "sit";
  seq: number;
}
export interface Member {
  accessCodeId?: string;
  accessSessionId?: string;
  audioUnlocked?: boolean;
  id: string;
  name: string;
  avatar: Avatar;
  seat: number;
  bot: boolean;
  ready: boolean;
  lastSeen: number;
  departed?: boolean;
  standingPose?: Pose;
  poseAt?: number;
  pose: Pose;
}
export interface OnlineGame {
  status: "lobby" | "playing" | "finished";
  round: number;
  automatic?: boolean;
  nextAt?: number;
  flagAwards?: {memberId:string;count:number;at:number}[];
  // Shared flag ceremony: the server advances after delivery, never a new ready click.
  audioError?: string;
  scores?: Record<string,number>;
  order: string[];
  cursor: number;
  hands: Record<
    string,
    { ids: string[]; matched: string[]; plaque?: FestivalPlaque }
  >;
  call: null | {
    id?: string;
    audioId?: string;
    audioRevision?: number;
    duration?: number;
    preparingSince?: number;
    prelude?: {url:string;duration:number};
    ready?: string[];
    blocked?: string[];
    card: BaiChoiCard;
    startedAt: number;
    acks: string[];
    claims: string[];
    scheduleConfirmed?: string[];
    phase: "preparing" | "chant" | "claim" | "resolved";
    claimUntil: number;
  };
  winners: string[];
  rewarded: boolean;
  announced?: string[];
}
export interface RoomState {
  id: string;
  name: string;
  mode: MapMode;
  hostId: string;
  createdAt: number;
  expiresAt: number;
  revision: number;
  members: Member[];
  game: OnlineGame;
  deck: BaiChoiCard[];
  plaques: FestivalPlaque[];
  closed: boolean;
  banned?: string[];
  mediaRemovals?: {id:string;at:number}[];
}
export interface RoomView extends Omit<RoomState, "deck" | "plaques" | "game"> {
  selfId: string;
  serverNow: number;
  cards: Pick<
    BaiChoiCard,
    "id" | "name" | "imageUrl" | "handImageUrl" | "isDemo"
  >[];
  game: Omit<OnlineGame, "order">;
}
export const seatPoses = [
  [-7.6, -2.2, Math.PI / 4],
  [-8.6, 1.8, Math.PI / 2.5],
  [-7.8, 5.8, (2 * Math.PI) / 3],
  [7.6, -2.2, -Math.PI / 4],
  [8.6, 1.8, -Math.PI / 2.5],
  [7.8, 5.8, (-2 * Math.PI) / 3],
  [-4.4, 8.8, (3 * Math.PI) / 4],
  [4.4, 8.8, (-3 * Math.PI) / 4],
  [0, 9.8, Math.PI],
].map(
  ([x, z, yaw]) =>
    ({ x: x * 1.2, y: 1.46, z: z * 1.2, yaw, action: "sit", seq: 0 }) as Pose,
);
export function idlePose(seat: number): Pose {
  return {
    x: ((seat % 3) - 1) * 1.5,
    y: 0,
    // Stand in the open approach, clear of the seated audience at z=4–6.
    z: -2 + Math.floor(seat / 3),
    yaw: Math.PI,
    action: "idle",
    seq: 0,
  };
}
export function emptyGame(): OnlineGame {
  return {
    status: "lobby",
    round: 0,
    order: [],
    cursor: 0,
    hands: {},
    call: null,
    winners: [],
    rewarded: false,
  };
}
