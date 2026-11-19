/** Scoped research contexts — not universal representations of either province. */
export type HeritageMode = 'hoi_an' | 'binh_dinh';
export interface HeritageModeInfo {
  id: HeritageMode;
  title: string;
  subtitle: string;
  formatNote: string;
  researchStatus: string;
}
export const HERITAGE_MODES: Record<HeritageMode, HeritageModeInfo> = {
  hoi_an: {
    id: 'hoi_an', title: 'Hội An', subtitle: 'Phố cổ · sông nước · sân hội',
    formatNote: 'Không gian sân hội gồm chòi và khu vực chiếu. Vai trò ngồi chiếu sẽ được chốt theo khảo sát.',
    researchStatus: 'Lời hô, bộ bài và quy trình địa phương: chờ nhóm cung cấp tư liệu xác minh.',
  },
  binh_dinh: {
    id: 'binh_dinh', title: 'Bình Định', subtitle: 'Sân hội · chòi tre · cộng đồng',
    formatNote: 'Người tham dự ngồi trên chòi. Bố cục được dựng thành sân hội riêng, không dùng phố cổ Hội An.',
    researchStatus: 'Lời hô, bộ bài và nghi thức tại điểm khảo sát: chờ nhóm cung cấp tư liệu xác minh.',
  },
};
export const CULTURAL_DISCLAIMER = 'Đây là trải nghiệm nhập môn dựa trên hai bối cảnh được nhóm khảo sát; không phải mô phỏng đầy đủ Bài Chòi Trung Bộ và không thay thế trải nghiệm trực tiếp cùng nghệ nhân, cộng đồng.';
