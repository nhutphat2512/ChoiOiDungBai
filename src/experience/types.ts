export type ExperienceMode = "single" | "multiplayer";
export const eventNames = [
  "page_view",
  "experience_start",
  "map_selected",
  "game_start",
  "game_complete",
  "photobooth_enter",
  "photo_success",
  "room_created",
  "room_joined",
  "multiplayer_complete",
  "tutorial_open",
] as const;
export type ExperienceEvent = (typeof eventNames)[number];
export const eventLabels: Record<ExperienceEvent, string> = {
  page_view: "Lượt xem trang",
  experience_start: "Bắt đầu trải nghiệm",
  map_selected: "Chọn bản đồ",
  game_start: "Bắt đầu ván",
  game_complete: "Hoàn thành ván",
  photobooth_enter: "Vào photobooth",
  photo_success: "Chụp ảnh thành công",
  room_created: "Tạo phòng",
  room_joined: "Tham gia phòng",
  multiplayer_complete: "Hoàn thành ván online",
  tutorial_open: "Mở hướng dẫn luật chơi",
};
export const ANALYTICS_POLICY = "experience-analytics-v1-2026-11-29";
export interface CaptionCue {
  id: string;
  start: number;
  end: number;
  text: string;
}
export interface CaptionRecord {
  id: string;
  revision: number;
  mode: "hoi_an" | "binh_dinh";
  cardId: string;
  audioId: string;
  audioRevision: number;
  duration: number;
  cues: CaptionCue[];
  source: string;
  verifier: string;
  verification: string;
  status: "draft" | "review" | "confirmed";
  published: boolean;
  updatedAt: string;
  confirmedBy?: string;
}
export function cueAt(cues: CaptionCue[], time: number) {
  return cues.find((c) => time >= c.start && time < c.end)?.text || "";
}
