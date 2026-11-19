export type GameMode = 'hoi_an' | 'binh_dinh';
export type ResourceKind = 'card' | 'plaque' | 'festival' | 'audio' | 'chant';
export type PublicationStatus = 'draft' | 'review' | 'published';
export interface GameResource {
  id: string;
  mode: GameMode;
  kind: ResourceKind;
  title: string;
  text: string;
  source: string;
  verification: string;
  isDemo: boolean;
  status: PublicationStatus;
  cardId: string;
  cardIds?: string[];
  audioId: string;
  file?: { name: string; mime: string; size: number; storedName: string };
  updatedAt: string;
  revision: number;
}
export const RESOURCE_LABELS: Record<ResourceKind, string> = { plaque: 'Thẻ lớn cầm trên tay (3 quân)', card: 'Quân bài con', festival: 'Hình ảnh hội chơi', audio: 'Âm thanh', chant: 'Câu thai và liên kết' };
export const STATUS_LABELS: Record<PublicationStatus, string> = { draft: 'Bản nháp', review: 'Chờ kiểm chứng', published: 'Đã xuất bản' };
