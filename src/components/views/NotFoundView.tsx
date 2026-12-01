import React from 'react';
import { NavTab } from '../Header.tsx';
import { OFFICIAL_LINKS } from '../../data/initialData.ts';

interface NotFoundViewProps {
  onSelectTab: (tab: NavTab) => void;
}

export const NotFoundView: React.FC<NotFoundViewProps> = ({ onSelectTab }) => {
  return (
    <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-6">
      <div className="w-24 h-24 rounded-3xl bg-[#FAF3E8] border border-[#E9D9C3] p-3 mx-auto flex items-center justify-center shadow-md">
        <img
          src={OFFICIAL_LINKS.logoUrl}
          alt="Chòi Oi Đúng Bài"
          className="w-full h-full object-contain"
        />
      </div>

      <div className="space-y-2">
        <span className="text-xs font-bold uppercase tracking-wider text-[#F57200]">
          [ Lỗi 404 · Không Tìm Thấy Trang ]
        </span>
        <h1 className="font-folk font-black text-3xl sm:text-4xl text-[#241C16]">
          Chòi Oi, Trật Bài Rồi!
        </h1>
        <p className="text-sm italic font-folk text-[#5C4A3C]">
          “Canh chòi đã vãn, người đi / Đường này không có thẻ chi mà tìm!”
        </p>
      </div>

      <p className="text-xs sm:text-sm text-[#7E6A58] max-w-md mx-auto leading-relaxed">
        Trang bạn đang tìm kiếm có thể đã bị di chuyển hoặc không tồn tại. Mời bạn quay trở lại sân khấu chính của Hội Bài Chòi nhé!
      </p>

      <div className="pt-4 flex flex-wrap items-center justify-center gap-3">
        <button
          onClick={() => onSelectTab('home')}
          className="px-6 py-3 rounded-xl bg-[#F57200] hover:bg-[#D96100] active:scale-95 text-white font-bold text-xs tracking-wide transition-all shadow-md cursor-pointer"
        >
          [ Về Sân Khấu Chính → ]
        </button>

        <button
          onClick={() => onSelectTab('social')}
          className="px-6 py-3 rounded-xl bg-white border border-[#E9D9C3] hover:bg-[#FAF3E8] text-[#241C16] font-bold text-xs tracking-wide transition-all shadow-xs cursor-pointer"
        >
          [ Ghé Góc Truyền Thông → ]
        </button>
      </div>
    </div>
  );
};
