import React, { useState } from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { CharacterItem } from '../../types/index.ts';
import { LightboxItem } from '../LightboxModal.tsx';
import { OFFICIAL_LINKS } from '../../data/initialData.ts';

interface CharactersViewProps {
  onOpenLightbox: (item: LightboxItem) => void;
}

export const CharactersView: React.FC<CharactersViewProps> = ({ onOpenLightbox }) => {
  const { characters } = useApp();
  const [selectedCharacter, setSelectedCharacter] = useState<CharacterItem>(characters[0]);
  const [viewMode, setViewMode] = useState<'colored' | 'sketch'>('colored');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-16">
      {/* HEADER SECTION (Zero icons) */}
      <section className="text-center space-y-4 max-w-3xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F57200]/10 border border-[#F57200]/25 text-[#F57200] text-xs font-bold tracking-wide">
          <span>[ BỘ THIẾT KẾ NHÂN VẬT DÂN GIAN ]</span>
        </div>

        <h1 className="font-folk font-black text-3xl sm:text-4xl lg:text-5xl text-[#241C16] tracking-tight leading-tight">
          Thế Giới Nhân Vật <br />
          <span className="text-[#F57200]">“CHÒI OI ĐÚNG BÀI”</span>
        </h1>

        <p className="text-base text-[#5C4A3C] leading-relaxed">
          Gặp gỡ những gương mặt tạo nên không khí tưng bừng của hội chơi Bài Chòi: từ Anh Hiệu dí dỏm, Chị Hiệu duyên dáng cho đến các bạn trẻ Gen Z lần đầu bước chân lên chòi cao.
        </p>

        {/* View mode toggle: Colored vs Sketch Line Art */}
        <div className="pt-2 flex items-center justify-center gap-2">
          <div className="inline-flex p-1 rounded-xl bg-white border border-[#E9D9C3] shadow-xs">
            <button
              onClick={() => setViewMode('colored')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                viewMode === 'colored'
                  ? 'bg-[#F57200] text-white shadow-xs'
                  : 'text-[#5C4A3C] hover:text-[#241C16]'
              }`}
            >
              [ Bản Màu Hoàn Thiện ]
            </button>

            <button
              onClick={() => setViewMode('sketch')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                viewMode === 'sketch'
                  ? 'bg-[#0F5B47] text-white shadow-xs'
                  : 'text-[#5C4A3C] hover:text-[#241C16]'
              }`}
            >
              [ Bản Phác Thảo Chì (Line Art) ]
            </button>
          </div>
        </div>
      </section>

      {/* FEATURED SPOTLIGHT CARD */}
      <section className="rounded-3xl bg-white border border-[#E9D9C3] overflow-hidden shadow-md">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center p-6 sm:p-10">
          {/* Character Artwork */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center">
            <div
              onClick={() =>
                onOpenLightbox({
                  title: `${selectedCharacter.name} — ${viewMode === 'sketch' ? 'Bản phác thảo nét' : 'Bản màu chính thức'}`,
                  image: viewMode === 'sketch' && selectedCharacter.sketchImage ? selectedCharacter.sketchImage : selectedCharacter.image,
                  description: selectedCharacter.story,
                  categoryLabel: 'Nhân Vật',
                  socialLink: selectedCharacter.socialLink || OFFICIAL_LINKS.tiktok,
                })
              }
              className="relative w-full max-w-sm aspect-square rounded-2xl bg-[#FFF9F0] border-2 border-[#E9D9C3] p-4 flex items-center justify-center shadow-inner cursor-zoom-in group"
            >
              <img
                src={
                  viewMode === 'sketch' && selectedCharacter.sketchImage
                    ? selectedCharacter.sketchImage
                    : selectedCharacter.image
                }
                alt={selectedCharacter.name}
                referrerPolicy="no-referrer"
                className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-300"
              />

              <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-lg bg-black/70 text-white text-xs font-bold opacity-0 group-hover:opacity-100 transition-opacity">
                [ Phóng to + ]
              </div>
            </div>

            <p className="text-[11px] text-[#A89482] mt-3 italic text-center">
              {viewMode === 'sketch'
                ? 'Đang xem: Bản vẽ nét phác thảo khái niệm ban đầu của nhân vật'
                : 'Đang xem: Minh họa màu hoàn thiện với trang phục họa tiết dân gian'}
            </p>
          </div>

          {/* Character Bio & Personality */}
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-lg text-xs font-bold uppercase tracking-wider bg-[#F57200]/10 text-[#F57200]">
                  {selectedCharacter.tag}
                </span>
                <span className="text-xs font-bold text-[#0F5B47]">
                  {selectedCharacter.title}
                </span>
              </div>

              <h2 className="font-folk font-black text-3xl sm:text-4xl text-[#241C16]">
                {selectedCharacter.name}
              </h2>
              <p className="text-sm font-semibold text-[#0F5B47]">
                Vai trò: {selectedCharacter.role}
              </p>
            </div>

            <p className="text-sm sm:text-base text-[#5C4A3C] leading-relaxed">
              {selectedCharacter.story}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-3.5 rounded-xl bg-[#FAF3E8] border border-[#E9D9C3] space-y-1">
                <strong className="text-[#241C16] block font-bold">Tính cách nổi bật</strong>
                <p className="text-[#7E6A58]">{selectedCharacter.personality}</p>
              </div>

              <div className="p-3.5 rounded-xl bg-[#FAF3E8] border border-[#E9D9C3] space-y-1">
                <strong className="text-[#241C16] block font-bold">Đạo cụ biểu diễn</strong>
                <p className="text-[#7E6A58]">{selectedCharacter.prop}</p>
              </div>
            </div>

            {/* Signature Folk Song / Verse */}
            {selectedCharacter.signatureSong && (
              <div className="p-4 rounded-xl bg-[#0F5B47]/10 border border-[#0F5B47]/20 space-y-1">
                <span className="text-[11px] font-bold text-[#0F5B47] uppercase tracking-wider block">
                  Câu Thai Đặc Trưng
                </span>
                <p className="text-sm italic font-folk text-[#241C16] font-semibold">
                  “{selectedCharacter.signatureSong}”
                </p>
              </div>
            )}

            {/* Direct Social Link for Character */}
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <a
                href={selectedCharacter.socialLink || OFFICIAL_LINKS.tiktok}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 rounded-xl bg-[#F57200] hover:bg-[#D96100] text-white text-xs font-bold transition-all shadow-xs"
              >
                Xem video nhân vật trên TikTok / Fanpage [ ↗ ]
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* CHARACTER ROSTER SELECTOR */}
      <section className="space-y-6">
        <div className="border-b border-[#E9D9C3] pb-4">
          <span className="text-xs font-bold uppercase tracking-wider text-[#F57200]">
            Danh Sách Nhân Vật
          </span>
          <h3 className="font-folk font-bold text-2xl text-[#241C16] mt-1">
            Chọn Nhân Vật Để Xem Chi Tiết
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {characters.map((char, index) => {
            const isCurrent = char.id === selectedCharacter.id;
            return (
              <div
                key={char.id}
                onClick={() => setSelectedCharacter(char)}
                className={`rounded-2xl p-5 border transition-all cursor-pointer flex flex-col justify-between space-y-3 ${
                  isCurrent
                    ? 'bg-[#FAF3E8] border-[#F57200] shadow-md ring-2 ring-[#F57200]/20'
                    : 'bg-white border-[#E9D9C3] hover:border-[#F57200]/50 hover:shadow-xs'
                }`}
              >
                <div className="aspect-square w-full rounded-xl bg-[#FFF9F0] overflow-hidden flex items-center justify-center p-3 border border-[#F1E4D4]">
                  <img
                    src={char.image}
                    alt={char.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-[#F57200] uppercase tracking-wider">
                      {char.tag}
                    </span>
                    <span className="text-[11px] font-mono text-[#A89482]">
                      [ 0{index + 1} ]
                    </span>
                  </div>
                  <h4 className="font-folk font-bold text-lg text-[#241C16]">
                    {char.name}
                  </h4>
                  <p className="text-xs text-[#7E6A58] line-clamp-1">
                    {char.role}
                  </p>
                </div>

                <div className="pt-2 border-t border-[#F1E4D4] flex items-center justify-between text-xs font-bold">
                  <span className={isCurrent ? 'text-[#F57200]' : 'text-[#7E6A58]'}>
                    {isCurrent ? '[ Đang chọn ]' : '[ Xem chi tiết ]'}
                  </span>
                  <span className="text-[#F57200]">→</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* FULL CHARACTER LINEUP ARTWORK BANNER */}
      <section className="rounded-3xl bg-[#FFF9F0] border border-[#E9D9C3] p-6 sm:p-8 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#0F5B47]">
              Toàn Bộ Đội Hình
            </span>
            <h3 className="font-folk font-bold text-xl text-[#241C16]">
              Tranh Minh Họa Dàn Nhân Vật Hội Chòi
            </h3>
          </div>

          <button
            onClick={() =>
              onOpenLightbox({
                title: 'Dàn Nhân Vật Minh Họa Bài Chòi Toàn Diện',
                image: '/assets/aistudio/8_96865823.png',
                description: 'Bộ minh họa các tư thế nhân vật diễu hành trong hội chơi Bài Chòi.',
                categoryLabel: 'Nhân Vật',
                dimensions: '1920 x 1080 px',
                socialLink: OFFICIAL_LINKS.tiktok,
              })
            }
            className="px-4 py-2 rounded-xl bg-[#0F5B47] text-white text-xs font-bold hover:bg-[#0C4535] transition-colors cursor-pointer self-start sm:self-auto"
          >
            [ Phóng to tác phẩm gốc + ]
          </button>
        </div>

        <div
          onClick={() =>
            onOpenLightbox({
              title: 'Dàn Nhân Vật Minh Họa Bài Chòi Toàn Diện',
              image: '/assets/aistudio/8_96865823.png',
              description: 'Bộ minh họa các tư thế nhân vật diễu hành trong hội chơi Bài Chòi.',
              categoryLabel: 'Nhân Vật',
              dimensions: '1920 x 1080 px',
              socialLink: OFFICIAL_LINKS.tiktok,
            })
          }
          className="aspect-16/9 sm:aspect-21/9 w-full rounded-2xl bg-white border border-[#E9D9C3] p-4 flex items-center justify-center cursor-zoom-in overflow-hidden shadow-inner group"
        >
          <img
            src="/assets/aistudio/8_96865823.png"
            alt="Dàn nhân vật Bài Chòi"
            referrerPolicy="no-referrer"
            className="w-full h-full object-contain group-hover:scale-102 transition-transform duration-300"
          />
        </div>
      </section>
    </div>
  );
};
