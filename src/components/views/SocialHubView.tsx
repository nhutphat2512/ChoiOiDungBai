import React, { useState } from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { OFFICIAL_LINKS } from '../../data/initialData.ts';
import { SocialPostCard } from '../SocialPostCard.tsx';
import { PlatformType } from '../../types/index.ts';
import { NavTab } from '../Header.tsx';

interface SocialHubViewProps {
  onSelectTab: (tab: NavTab) => void;
}

export const SocialHubView: React.FC<SocialHubViewProps> = ({ onSelectTab }) => {
  const { posts } = useApp();
  const [platformFilter, setPlatformFilter] = useState<'all' | PlatformType>('all');
  const [mediaFilter, setMediaFilter] = useState<'all' | 'video' | 'image' | 'album'>('all');

  // Filter posts by platform and media type
  const filteredPosts = posts.filter(post => {
    // Platform match
    if (platformFilter !== 'all' && post.platform !== platformFilter) {
      return false;
    }
    // Media match
    if (mediaFilter === 'video') {
      const isVid = post.mediaType === 'video' || post.mediaType === 'reel' || post.platform === 'tiktok';
      if (!isVid) return false;
    } else if (mediaFilter === 'album') {
      const isAlb = post.mediaType === 'album' || (post.subAttachments && post.subAttachments.length > 1);
      if (!isAlb) return false;
    } else if (mediaFilter === 'image') {
      if (post.mediaType === 'video' || post.mediaType === 'reel' || post.platform === 'tiktok') {
        return false;
      }
    }
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-12">
      {/* BRAND HEADER SECTION */}
      <section className="text-center space-y-5 max-w-3xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F57200]/10 border border-[#F57200]/25 text-[#F57200] text-xs font-bold tracking-wide">
          <span>[ CHÒI ƠI ĐÚNG BÀI · KHÔNG GIAN KẾT NỐI ]</span>
        </div>

        <h1 className="font-folk font-black text-3xl sm:text-4xl lg:text-5xl text-[#241C16] tracking-tight leading-tight">
          CHUYỆN NHÀ CHÒI
        </h1>

        <p className="font-folk text-lg sm:text-xl text-[#F57200] font-bold">
          Những câu chuyện, hình ảnh và khoảnh khắc mới nhất từ CHÒI ƠI ĐÚNG BÀI.
        </p>

        <p className="text-sm sm:text-base text-[#5C4A3C] leading-relaxed italic max-w-2xl mx-auto">
          “Từ những nét văn hóa dân gian đến những câu chuyện được kể theo cách của hôm nay.”
        </p>

        {/* Top Follow Channels Bar */}
        <div className="pt-3 flex flex-wrap items-center justify-center gap-3">
          <a
            href={OFFICIAL_LINKS.facebook}
            target="_blank"
            rel="noopener noreferrer"
            className="px-5 py-2.5 rounded-xl bg-[#1877F2] hover:bg-[#1567d3] text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
          >
            Ghé thăm Facebook [ ↗ ]
          </a>

          <a
            href={OFFICIAL_LINKS.tiktok}
            target="_blank"
            rel="noopener noreferrer"
            className="px-5 py-2.5 rounded-xl bg-black hover:bg-stone-800 text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
          >
            Khám phá TikTok [ ↗ ]
          </a>
        </div>
      </section>

      {/* FILTER BUTTONS & CONTROLS */}
      <section className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#E9D9C3] pb-4">
          {/* Platform Filters */}
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'all', label: 'Tất cả câu chuyện', count: posts.length },
              {
                id: 'facebook',
                label: 'Facebook Fanpage',
                count: posts.filter(p => p.platform === 'facebook').length,
              },
              {
                id: 'tiktok',
                label: 'Kênh TikTok',
                count: posts.filter(p => p.platform === 'tiktok').length,
              },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setPlatformFilter(tab.id as any)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  platformFilter === tab.id
                    ? 'bg-[#F57200] text-white shadow-xs'
                    : 'text-[#5C4A3C] bg-white border border-[#E9D9C3] hover:bg-[#FAF3E8]'
                }`}
              >
                <span>{tab.label}</span>
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                  platformFilter === tab.id ? 'bg-white/25 text-white' : 'bg-stone-100 text-stone-600'
                }`}>
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          {/* Media Type Filters */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-[#7E6A58] font-semibold mr-1">Định dạng:</span>
            {[
              { id: 'all', label: 'Tất cả' },
              { id: 'video', label: 'Video & Reels' },
              { id: 'album', label: 'Album ảnh' },
              { id: 'image', label: 'Bài viết & Ảnh' },
            ].map(m => (
              <button
                key={m.id}
                onClick={() => setMediaFilter(m.id as any)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  mediaFilter === m.id
                    ? 'bg-[#0F5B47] text-white'
                    : 'text-[#7E6A58] hover:bg-[#FAF3E8]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* POSTS CARDS GRID */}
        {filteredPosts.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredPosts.map(post => (
              <SocialPostCard key={post.id} post={post} />
            ))}
          </div>
        ) : (
          <div className="text-center py-16 px-4 rounded-3xl bg-white border border-[#E9D9C3] space-y-3">
            <div className="text-sm font-bold text-[#A89482]">[ Không có câu chuyện trong bộ lọc này ]</div>
            <h3 className="font-folk font-bold text-lg text-[#241C16]">
              Chưa tìm thấy nội dung phù hợp
            </h3>
            <p className="text-xs text-[#7E6A58]">
              Vui lòng chọn danh mục lọc khác để tiếp tục khám phá các câu chuyện từ Fanpage và TikTok.
            </p>
          </div>
        )}
      </section>

      {/* BOTTOM WARM FOLLOW & CONTACT BAR */}
      <section className="p-8 sm:p-10 rounded-3xl bg-[#FAF3E8] border border-[#E9D9C3] flex flex-col lg:flex-row items-center justify-between gap-6 shadow-xs">
        <div className="space-y-2 text-center lg:text-left">
          <h3 className="font-folk font-black text-xl sm:text-2xl text-[#241C16]">
            Theo Dõi & Liên Hệ Tụi Mình
          </h3>
          <p className="text-xs sm:text-sm text-[#5C4A3C] max-w-xl">
            Cùng CHÒI ƠI ĐÚNG BÀI lan tỏa tình yêu Bài Chòi và đón xem những câu chuyện, video thú vị tiếp theo trên mạng xã hội nhé!
          </p>
          <div className="pt-1 flex flex-wrap items-center justify-center lg:justify-start gap-x-4 gap-y-1 text-xs text-[#7E6A58]">
            <span>📧 <strong>Email:</strong> <a href={`mailto:${OFFICIAL_LINKS.email}`} className="text-[#0F5B47] hover:underline font-semibold">{OFFICIAL_LINKS.email}</a></span>
            <span>📞 <strong>Hotline:</strong> <strong className="text-[#241C16]">{OFFICIAL_LINKS.phone}</strong> ({OFFICIAL_LINKS.manager})</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 shrink-0">
          <a
            href={OFFICIAL_LINKS.facebook}
            target="_blank"
            rel="noopener noreferrer"
            className="px-5 py-2.5 rounded-xl bg-[#1877F2] text-white text-xs font-bold hover:bg-[#1567d3] transition-colors shadow-xs"
          >
            Ghé thăm Facebook [ ↗ ]
          </a>

          <a
            href={OFFICIAL_LINKS.tiktok}
            target="_blank"
            rel="noopener noreferrer"
            className="px-5 py-2.5 rounded-xl bg-black text-white text-xs font-bold hover:bg-stone-800 transition-colors shadow-xs"
          >
            Khám phá TikTok [ ↗ ]
          </a>
        </div>
      </section>
    </div>
  );
};

