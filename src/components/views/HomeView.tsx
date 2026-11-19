import React from 'react';
import { NavTab } from '../Header.tsx';
import { useApp } from '../../context/AppContext.tsx';
import { OFFICIAL_LINKS } from '../../data/initialData.ts';
import { ColorSwatchCard } from '../ColorSwatchCard.tsx';
import { SocialPostCard } from '../SocialPostCard.tsx';
import { LightboxItem } from '../LightboxModal.tsx';

interface HomeViewProps {
  onSelectTab: (tab: NavTab) => void;
  onOpenLightbox: (item: LightboxItem) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({ onSelectTab, onOpenLightbox }) => {
  const { posts, colorSwatches, characters, publications } = useApp();

  const featuredPosts = posts.filter(p => p.isFeatured).slice(0, 3);
  const heroKeyVisual = publications.find(p => p.category === 'keyvisual') || publications[0];

  return (
    <div className="space-y-20 lg:space-y-28 pb-20">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#FAF3E8] via-[#FFF9F0] to-[#FFFDF9] border-b border-[#E9D9C3] pt-8 lg:pt-16 pb-16 lg:pb-24">
        {/* Folk border accents */}
        <div className="absolute top-0 inset-x-0 h-1 bg-[#F57200]" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
            {/* Left Column: Narrative & Call to Action */}
            <div className="lg:col-span-6 space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F57200]/10 border border-[#F57200]/25 text-[#F57200] text-xs font-bold tracking-wide">
                <span>[ DI SẢN VĂN HÓA PHI VẬT THỂ UNESCO · NGHỆ THUẬT BÀI CHÒI ]</span>
              </div>

              <h1 className="font-folk font-black text-4xl sm:text-5xl lg:text-6xl text-[#241C16] tracking-tight leading-[1.15]">
                CHÒI OI <br />
                <span className="text-[#F57200] drop-shadow-xs">ĐÚNG BÀI!</span>
              </h1>

              <p className="text-base sm:text-lg text-[#5C4A3C] leading-relaxed max-w-xl mx-auto lg:mx-0">
                {OFFICIAL_LINKS.tagline}
              </p>

              <p className="text-sm text-[#7E6A58] leading-relaxed max-w-lg mx-auto lg:mx-0">
                Không gian truyền thông đa nền tảng giới thiệu nghệ thuật Bài Chòi miền Trung — Di sản Văn hóa Phi vật thể UNESCO (2017).
              </p>

              {/* Action Buttons (Zero icon rule) */}
              <div className="pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-4">
                <button
                  onClick={() => onSelectTab('about')}
                  className="px-6 py-3.5 rounded-xl bg-[#F57200] hover:bg-[#D96100] active:scale-95 text-white font-bold text-sm shadow-md hover:shadow-lg transition-all cursor-pointer"
                >
                  Khám phá dự án →
                </button>

                <button
                  onClick={() => onSelectTab('identity')}
                  className="px-6 py-3.5 rounded-xl bg-[#FAF3E8] hover:bg-[#F1E4D4] text-[#241C16] border border-[#E9D9C3] font-bold text-sm transition-all cursor-pointer"
                >
                  Bộ nhận diện thương hiệu →
                </button>
              </div>

              {/* Social Channels Quick Connect */}
              <div className="pt-4 border-t border-[#E9D9C3] flex flex-wrap items-center justify-center lg:justify-start gap-3 text-xs">
                <span className="text-[#7E6A58] font-medium">Theo dõi tụi mình tại:</span>
                <a
                  href={OFFICIAL_LINKS.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-[#1877F2]/10 text-[#1877F2] font-bold hover:bg-[#1877F2]/20 transition-colors"
                >
                  Facebook Fanpage [ ↗ ]
                </a>
                <a
                  href={OFFICIAL_LINKS.tiktok}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-black/10 text-[#111] font-bold hover:bg-black/20 transition-colors"
                >
                  TikTok Channel [ ↗ ]
                </a>
              </div>
            </div>

            {/* Right Column: Master Key Visual Stage */}
            {heroKeyVisual && <div className="lg:col-span-6 flex justify-center">
              <div className="relative w-full max-w-xl group">
                <div className="absolute -inset-2 rounded-3xl bg-gradient-to-tr from-[#F57200]/20 via-[#F3B200]/20 to-[#00BFA5]/20 blur-md group-hover:blur-lg transition-all" />

                <div
                  onClick={() =>
                    onOpenLightbox({
                      title: heroKeyVisual.title,
                      image: heroKeyVisual.image,
                      description: heroKeyVisual.description,
                      categoryLabel: 'Key Visual',
                      dimensions: heroKeyVisual.dimensions,
                      tags: heroKeyVisual.tags,
                      socialLink: heroKeyVisual.socialLink,
                    })
                  }
                  className="relative rounded-2xl border-2 border-[#E9D9C3] bg-white p-2 shadow-xl hover:shadow-2xl transition-all cursor-zoom-in overflow-hidden"
                  title="Nhấn để phóng to Key Visual gốc"
                >
                  <img
                    src={heroKeyVisual.image}
                    alt="Key Visual Chòi Oi Đúng Bài"
                    referrerPolicy="no-referrer"
                    className="w-full h-auto object-contain rounded-xl"
                  />

                  {/* Badge floating on corner */}
                  <div className="absolute bottom-4 left-4 right-4 p-3 rounded-xl bg-white/95 backdrop-blur-md border border-[#E9D9C3] flex items-center justify-between shadow-xs">
                    <div>
                      <span className="text-[11px] font-bold text-[#F57200] uppercase tracking-wider block">
                        Key Visual Chính Thức
                      </span>
                      <p className="text-xs font-semibold text-[#241C16] truncate">
                        Mái chòi tranh & Biểu trưng Bài Chòi hội xuân
                      </p>
                    </div>
                    <span className="text-[11px] font-bold text-[#F57200] shrink-0 ml-2">
                      [ Phóng to + ]
                    </span>
                  </div>
                </div>
              </div>
            </div>}
          </div>
        </div>
      </section>

      {/* 4-COLUMN TRUST & CULTURAL RECOGNITION STRIP (Zero icons) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
          <div className="p-5 rounded-2xl bg-white border border-[#E9D9C3] space-y-1.5 shadow-xs">
            <div className="text-xs font-bold uppercase tracking-wider text-[#F57200]">
              [ 01 · UNESCO 2017 ]
            </div>
            <h4 className="font-folk font-bold text-base text-[#241C16]">
              Di Sản Nhân Loại
            </h4>
            <p className="text-xs text-[#7E6A58] leading-relaxed">
              Nghệ thuật Bài Chòi Trung Bộ Việt Nam được ghi danh di sản văn hóa phi vật thể.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-[#E9D9C3] space-y-1.5 shadow-xs">
            <div className="text-xs font-bold uppercase tracking-wider text-[#0F5B47]">
              [ 02 · ĐỒ ÁN TỐT NGHIỆP ]
            </div>
            <h4 className="font-folk font-bold text-base text-[#241C16]">
              {OFFICIAL_LINKS.faculty}
            </h4>
            <p className="text-xs text-[#7E6A58] leading-relaxed">
              {OFFICIAL_LINKS.university} · Kết hợp bản sắc truyền thống và tinh thần tuổi trẻ.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-[#E9D9C3] space-y-1.5 shadow-xs">
            <div className="text-xs font-bold uppercase tracking-wider text-[#00BFA5]">
              [ 03 · TÀI NGUYÊN GỐC ]
            </div>
            <h4 className="font-folk font-bold text-base text-[#241C16]">
              Logo & Ấn Phẩm Nhóm
            </h4>
            <p className="text-xs text-[#7E6A58] leading-relaxed">
              Sử dụng 100% file gốc Logo.png, key visual, bảng màu ngũ sắc và nhân vật của nhóm.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-[#E9D9C3] space-y-1.5 shadow-xs">
            <div className="text-xs font-bold uppercase tracking-wider text-[#F3B200]">
              [ 04 · ĐA NỀN TẢNG ]
            </div>
            <h4 className="font-folk font-bold text-base text-[#241C16]">
              Facebook & TikTok
            </h4>
            <p className="text-xs text-[#7E6A58] leading-relaxed">
              Không gian kết nối mọi bài viết, video ngắn và hoạt động truyền thông tới cộng đồng.
            </p>
          </div>
        </div>
      </section>

      {/* SECTION: BRAND IDENTITY HIGHLIGHTS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E9D9C3] pb-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#F57200]">
              Triển Lãm Trực Tuyến
            </span>
            <h2 className="font-folk font-black text-2xl sm:text-3xl text-[#241C16] mt-1">
              Bộ Nhận Diện “CHÒI OI ĐÚNG BÀI”
            </h2>
          </div>

          <button
            onClick={() => onSelectTab('identity')}
            className="text-xs font-bold text-[#F57200] hover:text-[#D96100] transition-colors cursor-pointer text-left"
          >
            Xem toàn bộ bộ nhận diện →
          </button>
        </div>

        {/* Featured Assets Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Logo System Showcase */}
          <div
            onClick={() =>
              onOpenLightbox({
                title: 'Hệ Thống Logo Chính Thức (Logo.png)',
                image: '/Logo.png',
                description: 'Logo Chòi Oi Đúng Bài — Biểu trưng mái chòi cách điệu và thư pháp dân gian.',
                categoryLabel: 'Logo',
                dimensions: '1920 x 1080 px',
                socialLink: OFFICIAL_LINKS.facebook,
              })
            }
            className="group rounded-2xl bg-white border border-[#E9D9C3] p-4 shadow-xs hover:shadow-md transition-all cursor-zoom-in space-y-3"
          >
            <div className="aspect-video w-full rounded-xl bg-[#FAF3E8] overflow-hidden flex items-center justify-center p-3 border border-[#F1E4D4]">
              <img
                src="/Logo.png"
                alt="Logo Chòi Oi Đúng Bài"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain group-hover:scale-105 transition-transform"
              />
            </div>
            <div>
              <span className="text-[11px] font-bold text-[#F57200] uppercase tracking-wider">
                Logo Chính Thức (Logo.png)
              </span>
              <h3 className="font-folk font-bold text-base text-[#241C16]">
                Logo Âm Bản & Dương Bản
              </h3>
              <p className="text-xs text-[#7E6A58] mt-1 line-clamp-2">
                Nét vẽ mái chòi dân gian phối hợp cùng nghệ thuật thư pháp đậm chất hội hè.
              </p>
            </div>
          </div>

          {/* Facebook Cover & Avatar */}
          <div
            onClick={() =>
              onOpenLightbox({
                title: 'Avatar & Facebook Cover Chính Thức',
                image: '/assets/aistudio/7_7b9ca865.png',
                description: 'Bộ nhận diện Fanpage mạng xã hội mang dấu ấn Trường Đại học FPT.',
                categoryLabel: 'Cover & Avatar',
                dimensions: 'Cover: 1640 x 624 px',
                socialLink: OFFICIAL_LINKS.facebook,
              })
            }
            className="group rounded-2xl bg-white border border-[#E9D9C3] p-4 shadow-xs hover:shadow-md transition-all cursor-zoom-in space-y-3"
          >
            <div className="aspect-video w-full rounded-xl bg-[#FAF3E8] overflow-hidden flex items-center justify-center p-2 border border-[#F1E4D4]">
              <img
                src="/assets/aistudio/7_7b9ca865.png"
                alt="Avatar & Cover Fanpage"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain group-hover:scale-105 transition-transform"
              />
            </div>
            <div>
              <span className="text-[11px] font-bold text-[#00BFA5] uppercase tracking-wider">
                Mạng Xã Hội
              </span>
              <h3 className="font-folk font-bold text-base text-[#241C16]">
                Avatar & Cover Fanpage
              </h3>
              <p className="text-xs text-[#7E6A58] mt-1 line-clamp-2">
                Dàn nhân vật và sân khấu chòi xuân được thiết kế chuẩn tỉ lệ mạng xã hội.
              </p>
            </div>
          </div>

          {/* Brand Identity & Materials */}
          <div
            onClick={() =>
              onOpenLightbox({
                title: 'Bảng Quy Chuẩn Nhận Diện & Nghiên Cứu Hoa Văn',
                image: '/assets/aistudio/2_fcc61f60.png',
                description: 'Bảng màu, chất liệu chiếu cói, mành tre và kiến trúc chòi Bài Chòi.',
                categoryLabel: 'Brand Identity',
                dimensions: '1920 x 1080 px',
                socialLink: OFFICIAL_LINKS.facebook,
              })
            }
            className="group rounded-2xl bg-white border border-[#E9D9C3] p-4 shadow-xs hover:shadow-md transition-all cursor-zoom-in space-y-3"
          >
            <div className="aspect-video w-full rounded-xl bg-[#FAF3E8] overflow-hidden flex items-center justify-center p-2 border border-[#F1E4D4]">
              <img
                src="/assets/aistudio/2_fcc61f60.png"
                alt="Bảng quy chuẩn nhận diện"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain group-hover:scale-105 transition-transform"
              />
            </div>
            <div>
              <span className="text-[11px] font-bold text-[#0F5B47] uppercase tracking-wider">
                Quy Chuẩn Đồ Họa
              </span>
              <h3 className="font-folk font-bold text-base text-[#241C16]">
                Hệ Màu & Chất Liệu Dân Gian
              </h3>
              <p className="text-xs text-[#7E6A58] mt-1 line-clamp-2">
                Hòa sắc cam, vàng, xanh ngọc, xanh lục và kem đan xen chất liệu mây tre mộc mạc.
              </p>
            </div>
          </div>
        </div>

        {/* Brand Color Swatches Strip */}
        <div className="pt-4">
          <div className="mb-4">
            <h4 className="font-folk font-bold text-lg text-[#241C16]">
              Bảng Màu Bản Sắc Thương Hiệu
            </h4>
            <p className="text-xs text-[#7E6A58]">
              Nhấn vào mã HEX để sao chép nhanh mã màu chính thức của dự án.
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {colorSwatches.map(swatch => (
              <ColorSwatchCard key={swatch.hex} swatch={swatch} />
            ))}
          </div>
        </div>
      </section>

      {/* SECTION: MEET THE CHARACTERS */}
      <section className="bg-[#FAF3E8] border-y border-[#E9D9C3] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E9D9C3] pb-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#F57200]">
                Thế Giới Dân Gian Sôi Nổi
              </span>
              <h2 className="font-folk font-black text-2xl sm:text-3xl text-[#241C16] mt-1">
                Gặp Gỡ Dàn Nhân Vật Bài Chòi
              </h2>
            </div>

            <button
              onClick={() => onSelectTab('characters')}
              className="text-xs font-bold text-[#F57200] hover:text-[#D96100] transition-colors cursor-pointer text-left"
            >
              Xem chi tiết thế giới nhân vật →
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {characters.map(char => (
              <div
                key={char.id}
                onClick={() => onSelectTab('characters')}
                className="group rounded-2xl bg-white border border-[#E9D9C3] p-5 shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between space-y-4"
              >
                <div className="aspect-square w-full rounded-xl bg-[#FFF9F0] overflow-hidden flex items-center justify-center p-3 border border-[#F1E4D4]">
                  <img
                    src={char.image}
                    alt={char.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain group-hover:scale-105 transition-transform"
                  />
                </div>

                <div className="space-y-1.5">
                  <span className="text-[11px] font-bold text-[#F57200] uppercase tracking-wider block">
                    {char.tag}
                  </span>
                  <h3 className="font-folk font-bold text-lg text-[#241C16]">
                    {char.name}
                  </h3>
                  <p className="text-xs font-medium text-[#0F5B47]">
                    {char.role}
                  </p>
                  <p className="text-xs text-[#7E6A58] line-clamp-2 pt-1 leading-relaxed">
                    {char.personality}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#F1E4D4] flex items-center justify-between text-xs text-[#F57200] font-bold">
                  <span>Tìm hiểu câu chuyện</span>
                  <span>→</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION: LATEST SOCIAL STORIES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E9D9C3] pb-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#F57200]">
              Không Gian Kết Nối
            </span>
            <h2 className="font-folk font-black text-2xl sm:text-3xl text-[#241C16] mt-1">
              CHUYỆN NHÀ CHÒI
            </h2>
            <p className="text-xs sm:text-sm text-[#7E6A58] mt-1">
              Những câu chuyện, hình ảnh và khoảnh khắc mới nhất từ CHÒI OI ĐÚNG BÀI.
            </p>
          </div>

          <button
            onClick={() => onSelectTab('social')}
            className="text-xs font-bold text-[#F57200] hover:text-[#D96100] transition-colors cursor-pointer text-left"
          >
            Khám phá Chuyện nhà Chòi →
          </button>
        </div>

        {posts.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {(featuredPosts.length > 0 ? featuredPosts : posts.slice(0, 3)).map(post => (
              <SocialPostCard key={post.id} post={post} />
            ))}
          </div>
        ) : (
          <div className="p-8 sm:p-10 rounded-3xl bg-white dark:bg-[#1E1712] border border-[#E9D9C3] dark:border-[#382A1E] text-center space-y-3 shadow-2xs">
            <span className="inline-block px-3 py-1 rounded-full bg-[#F57200]/10 text-[#F57200] text-xs font-bold">
              [ CHUYỆN NHÀ CHÒI · BÀI ĐĂNG TỰ NHIÊN ]
            </span>
            <h3 className="font-folk font-bold text-lg sm:text-xl text-[#241C16] dark:text-[#FAF3E8]">
              Khám Phá Các Câu Chuyện Trực Tiếp Từ Fanpage & TikTok
            </h3>
            <p className="text-xs sm:text-sm text-[#7E6A58] dark:text-[#A89482] max-w-lg mx-auto">
              Theo dõi kênh truyền thông chính thức của CHÒI OI ĐÚNG BÀI để cập nhật những bài viết, video và hình ảnh hội làng mới nhất.
            </p>
          </div>
        )}

        <div className="p-6 rounded-2xl bg-gradient-to-r from-[#F57200]/10 via-[#F3B200]/10 to-[#00BFA5]/10 border border-[#E9D9C3] flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="space-y-1 text-center sm:text-left">
            <h4 className="font-folk font-bold text-lg text-[#241C16]">
              Bạn muốn cập nhật những video và bài viết mới nhất?
            </h4>
            <p className="text-xs text-[#7E6A58]">
              Theo dõi ngay hai kênh truyền thông chính thức của dự án trên Facebook và TikTok!
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 shrink-0">
            <a
              href={OFFICIAL_LINKS.facebook}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 rounded-xl bg-[#1877F2] text-white text-xs font-bold hover:bg-[#1567d3] transition-colors shadow-xs"
            >
              Facebook Fanpage [ ↗ ]
            </a>

            <a
              href={OFFICIAL_LINKS.tiktok}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 rounded-xl bg-black text-white text-xs font-bold hover:bg-stone-800 transition-colors shadow-xs"
            >
              Kênh TikTok @choioidungbai_ [ ↗ ]
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};
