import React, { useState } from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { Publication, PublicationCategory } from '../../types/index.ts';
import { LightboxItem } from '../LightboxModal.tsx';
import { OFFICIAL_LINKS } from '../../data/initialData.ts';

interface PublicationsViewProps {
  onOpenLightbox: (item: LightboxItem) => void;
}

export const PublicationsView: React.FC<PublicationsViewProps> = ({ onOpenLightbox }) => {
  const { publications } = useApp();
  const [selectedCategory, setSelectedCategory] = useState<PublicationCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const categories: { id: PublicationCategory; label: string }[] = [
    { id: 'all', label: 'Tất cả ấn phẩm' },
    { id: 'keyvisual', label: 'Key Visual' },
    { id: 'identity', label: 'Bộ nhận diện (Logo.png)' },
    { id: 'character', label: 'Thiết kế nhân vật' },
    { id: 'cover', label: 'Avatar & Cover' },
    { id: 'elements', label: 'Họa tiết & Ứng dụng' },
  ];

  const filteredPublications = publications.filter(pub => {
    const matchesCategory =
      selectedCategory === 'all' || pub.category === selectedCategory;

    const cleanQuery = searchQuery.trim().toLowerCase();
    if (!cleanQuery) return matchesCategory;

    const matchesSearch =
      pub.title.toLowerCase().includes(cleanQuery) ||
      pub.description.toLowerCase().includes(cleanQuery) ||
      pub.tags.some(t => t.toLowerCase().includes(cleanQuery));

    return matchesCategory && matchesSearch;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-12">
      {/* HEADER SECTION (Zero icons) */}
      <section className="text-center space-y-4 max-w-3xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F57200]/10 border border-[#F57200]/25 text-[#F57200] text-xs font-bold tracking-wide">
          <span>[ THƯ VIỆN ẤN PHẨM VĂN HÓA & NGHỆ THUẬT ]</span>
        </div>

        <h1 className="font-folk font-black text-3xl sm:text-4xl lg:text-5xl text-[#241C16] tracking-tight leading-tight">
          Thư Viện Ấn Phẩm <br />
          <span className="text-[#F57200]">“CHÒI OI ĐÚNG BÀI”</span>
        </h1>

        <p className="text-base text-[#5C4A3C] leading-relaxed">
          Nơi lưu trữ và giới thiệu toàn bộ các tác phẩm thiết kế của dự án: từ biểu trưng hội xuân (Logo.png), quy chuẩn nhận diện, minh họa nhân vật đến các ấn phẩm truyền thông kết nối cùng Fanpage và TikTok.
        </p>
      </section>

      {/* FILTER & SEARCH BAR */}
      <section className="space-y-4">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 p-4 rounded-2xl bg-white border border-[#E9D9C3] shadow-xs">
          {/* Category tabs */}
          <div className="flex flex-wrap items-center gap-1.5 w-full md:w-auto">
            {categories.map(cat => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  selectedCategory === cat.id
                    ? 'bg-[#F57200] text-white shadow-xs'
                    : 'text-[#5C4A3C] hover:bg-[#FAF3E8]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Search box with text indicator */}
          <div className="w-full md:w-72 shrink-0">
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="[ Tìm ấn phẩm hoặc thẻ tag... ]"
              className="w-full px-4 py-2 rounded-xl text-xs bg-[#FAF3E8] border border-[#E9D9C3] focus:outline-hidden focus:ring-2 focus:ring-[#F57200]/30 text-[#241C16] placeholder-[#7E6A58]"
            />
          </div>
        </div>

        {/* Results count */}
        <div className="flex items-center justify-between text-xs text-[#7E6A58] px-1 font-mono">
          <span>
            Hiển thị <strong>{filteredPublications.length}</strong> ấn phẩm đồ án
          </span>
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="text-[#F57200] font-bold hover:underline cursor-pointer"
            >
              [ Xóa bộ lọc tìm kiếm ✕ ]
            </button>
          )}
        </div>
      </section>

      {/* PUBLICATIONS GRID */}
      {filteredPublications.length > 0 ? (
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPublications.map(pub => (
            <div
              key={pub.id}
              className="group rounded-2xl bg-white border border-[#E9D9C3] overflow-hidden shadow-xs hover:shadow-lg transition-all flex flex-col justify-between"
            >
              <div>
                {/* Media frame */}
                <div
                  onClick={() =>
                    onOpenLightbox({
                      title: pub.title,
                      image: pub.image,
                      description: pub.description,
                      categoryLabel: pub.categoryLabel,
                      dimensions: pub.dimensions,
                      tags: pub.tags,
                      socialLink: pub.socialLink || OFFICIAL_LINKS.facebook,
                    })
                  }
                  className="relative aspect-16/10 w-full bg-[#FAF3E8] p-3 flex items-center justify-center cursor-zoom-in overflow-hidden border-b border-[#F1E4D4]"
                >
                  <img
                    src={pub.image}
                    alt={pub.title}
                    referrerPolicy="no-referrer"
                    className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-300"
                  />

                  {/* Category Tag */}
                  <div className="absolute top-3 left-3 px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wide bg-white/95 text-[#241C16] border border-[#E9D9C3] shadow-xs">
                    {pub.categoryLabel}
                  </div>

                  <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-lg bg-black/70 text-white text-xs font-bold opacity-0 group-hover:opacity-100 transition-opacity">
                    [ Phóng to + ]
                  </div>
                </div>

                {/* Details */}
                <div className="p-5 space-y-3">
                  <h3 className="font-folk font-bold text-base sm:text-lg text-[#241C16] leading-snug line-clamp-2">
                    {pub.title}
                  </h3>

                  <p className="text-xs text-[#7E6A58] line-clamp-3 leading-relaxed">
                    {pub.description}
                  </p>

                  {/* Tags */}
                  {pub.tags && pub.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {pub.tags.map(tag => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 rounded text-[10px] font-medium bg-[#FAF3E8] text-[#5C4A3C] border border-[#E9D9C3]"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Card Footer: Realtime links */}
              <div className="px-5 py-3.5 bg-[#FAF3E8]/60 border-t border-[#F1E4D4] flex items-center justify-between text-xs">
                <a
                  href={pub.socialLink || OFFICIAL_LINKS.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-[#1877F2] hover:underline"
                >
                  [ Xem trên Fanpage ↗ ]
                </a>

                <button
                  onClick={() =>
                    onOpenLightbox({
                      title: pub.title,
                      image: pub.image,
                      description: pub.description,
                      categoryLabel: pub.categoryLabel,
                      dimensions: pub.dimensions,
                      tags: pub.tags,
                      socialLink: pub.socialLink || OFFICIAL_LINKS.facebook,
                    })
                  }
                  className="font-bold text-[#F57200] hover:text-[#D96100] cursor-pointer"
                >
                  [ Chi tiết + ]
                </button>
              </div>
            </div>
          ))}
        </section>
      ) : (
        <div className="text-center py-16 px-4 rounded-3xl bg-white border border-[#E9D9C3] space-y-3">
          <div className="text-sm font-bold text-[#A89482]">[ Không có ấn phẩm nào khớp ]</div>
          <h3 className="font-folk font-bold text-lg text-[#241C16]">
            Không tìm thấy ấn phẩm phù hợp
          </h3>
          <p className="text-xs text-[#7E6A58]">
            Vui lòng thử chọn danh mục khác hoặc xóa từ khóa tìm kiếm.
          </p>
        </div>
      )}
    </div>
  );
};
