export type ExperienceMode = "single" | "multiplayer";
export const eventNames = [
  "page_view",
  "game_open",
  "room_create_failed",
  "multiplayer_api_error",
  "asset_load_error",
  "page_load_fast",
  "page_load_slow",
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
  game_open: "Mở khu vực game",
  room_create_failed: "Tạo phòng thất bại",
  multiplayer_api_error: "Lỗi yêu cầu multiplayer",
  asset_load_error: "Lỗi tải tài nguyên",
  page_load_fast: "Mẫu tải trang dưới 3 giây",
  page_load_slow: "Mẫu tải trang từ 3 giây",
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
export const ANALYTICS_POLICY = "experience-analytics-v2-2026-11-30";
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
