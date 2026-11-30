import {UpdateHistory} from '../../experience/UpdateHistory.tsx';
import React from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { OFFICIAL_LINKS } from '../../data/initialData.ts';
import { LightboxItem } from '../LightboxModal.tsx';

interface AboutViewProps {
  onOpenLightbox: (item: LightboxItem) => void;
}

export const AboutView: React.FC<AboutViewProps> = ({ onOpenLightbox }) => {
  const { aboutContent } = useApp();

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-16">
      {/* HEADER SECTION (Zero icons) */}
      <section className="text-center space-y-4 max-w-3xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F57200]/10 border border-[#F57200]/25 text-[#F57200] text-xs font-bold tracking-wide">
          <span>[ VỀ DỰ ÁN TRUYỀN THÔNG VĂN HÓA ]</span>
        </div>

        <h1 className="font-folk font-black text-3xl sm:text-4xl lg:text-5xl text-[#241C16] tracking-tight leading-tight">
          Hành Trình Gìn Giữ & Lan Tỏa <br />
          <span className="text-[#F57200]">Nghệ Thuật Bài Chòi Dân Gian</span>
        </h1>

        <p className="text-base sm:text-lg text-[#5C4A3C] leading-relaxed">
          {aboutContent.headline}
        </p>

        <p className="text-xs font-semibold text-[#0F5B47] uppercase tracking-wider">
          Bảo tồn & Lan tỏa Di sản Bài Chòi · {OFFICIAL_LINKS.university}
        </p>
      </section>

      <UpdateHistory compact/>
      {/* EDITORIAL CHAPTER 1: BÀI CHÒI LÀ GÌ & GIÁ TRỊ VĂN HÓA */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-7 space-y-5 text-[#3A2D23] leading-relaxed text-sm sm:text-base">
          <div className="text-xs font-bold uppercase tracking-wider text-[#0F5B47]">
            [ Chương 01 · Cội Nguồn Di Sản ]
          </div>

          <h2 className="font-folk font-bold text-2xl sm:text-3xl text-[#241C16]">
            Nghệ Thuật Bài Chòi Là Gì?
          </h2>

          <p className="first-letter:text-5xl first-letter:font-folk first-letter:font-bold first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:text-[#F57200]">
            {aboutContent.baiChoiHeritage}
          </p>

          <p className="text-[#5C4A3C]">
            {aboutContent.culturalValue}
          </p>

          <div className="p-4 rounded-xl bg-[#FAF3E8] border border-[#E9D9C3] text-xs sm:text-sm text-[#5C4A3C]">
            <p className="italic font-medium">
              “Rủ nhau đi đánh Bài Chòi / Để cho con khóc cho lòi rốn ra!” — Câu ca dao quen thuộc khắc họa sức hút kỳ diệu và niềm say mê bất tận của đồng bào miền Trung đối với hội chơi dân dã này.
            </p>
          </div>
        </div>

        {/* Visual Callout */}
        <div className="lg:col-span-5">
          <div
            onClick={() =>
              onOpenLightbox({
                title: 'Nghiên Cứu Kiến Trúc Nhà Chòi Dân Gian',
                image: '/assets/aistudio/2_fcc61f60.png',
                description: 'Bản vẽ phác thảo cấu trúc nhà chòi: cổ ngũ sắc, vách mành tre, chiếu hoa và lồng đèn.',
                categoryLabel: 'Kiến Trúc & Hoa Văn',
                socialLink: OFFICIAL_LINKS.facebook,
              })
            }
            className="group rounded-2xl bg-white border border-[#E9D9C3] p-3 shadow-md hover:shadow-xl transition-all cursor-zoom-in"
          >
            <div className="aspect-4/3 w-full rounded-xl bg-[#FAF3E8] overflow-hidden flex items-center justify-center p-2">
              <img
                src="/assets/aistudio/2_fcc61f60.png"
                alt="Bản vẽ phác thảo cấu trúc chòi Bài Chòi"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain group-hover:scale-105 transition-transform"
              />
            </div>
            <div className="p-3 text-center">
              <span className="text-[11px] font-bold text-[#F57200] uppercase tracking-wider block">
                Tài Liệu Nghiên Cứu
              </span>
              <p className="text-xs font-semibold text-[#241C16]">
                Cấu trúc nhà chòi & họa tiết cổ truyền [ Phóng to + ]
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* EDITORIAL CHAPTER 2: LÝ DO CHỌN ĐỀ TÀI & SỨ MỆNH GEN Z */}
      <section className="p-8 sm:p-12 rounded-3xl bg-gradient-to-br from-[#FFF9F0] via-white to-[#FAF3E8] border border-[#E9D9C3] space-y-6">
        <div className="text-xs font-bold uppercase tracking-wider text-[#F57200]">
          [ Chương 02 · Tinh Thần Dự Án & Sứ Mệnh Người Trẻ ]
        </div>

        <h2 className="font-folk font-bold text-2xl sm:text-3xl text-[#241C16]">
          Tại Sao Nhóm Chọn Bài Chòi?
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-sm sm:text-base text-[#5C4A3C] leading-relaxed">
          <div className="space-y-4">
            <h3 className="font-folk font-bold text-lg text-[#0F5B47]">
              Khoảng Cách Thế Hệ & Nỗi Trăn Trở
            </h3>
            <p>{aboutContent.groupMotivation}</p>
            <p>
              Đối với nhiều người trẻ ngày nay, Bài Chòi vẫn còn ít được biết đến trực tiếp. Nhóm thực hiện dự án nhằm hệ thống hóa thông tin trò chơi dân gian thành tư liệu trực quan, dễ tiếp cận trên các nền tảng truyền thông số.
            </p>
          </div>

          <div className="space-y-4">
            <h3 className="font-folk font-bold text-lg text-[#F57200]">
              Cầu Nối Đa Nền Tảng Đến Thế Hệ Trẻ
            </h3>
            <p>{aboutContent.youthMission}</p>
            <p>{aboutContent.modernApproach}</p>
          </div>
        </div>
      </section>

      {/* EDITORIAL CHAPTER 3: Ý NGHĨA TÊN GỌI "CHÒI OI ĐÚNG BÀI" */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-5 order-2 lg:order-1">
          <div
            onClick={() =>
              onOpenLightbox({
                title: 'Key Visual Biểu Trưng "CHÒI OI ĐÚNG BÀI"',
                image: '/assets/aistudio/1_e5ff9299.png',
                description: 'Logo và trung tâm sân khấu hội chòi rực rỡ sắc xuân miền Trung.',
                categoryLabel: 'Key Visual',
                socialLink: OFFICIAL_LINKS.facebook,
              })
            }
            className="group rounded-2xl bg-white border border-[#E9D9C3] p-3 shadow-md hover:shadow-xl transition-all cursor-zoom-in"
          >
            <div className="aspect-video w-full rounded-xl bg-[#FAF3E8] overflow-hidden flex items-center justify-center p-2">
              <img
                src="/assets/aistudio/1_e5ff9299.png"
                alt="Key Visual Chòi Oi Đúng Bài"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain group-hover:scale-105 transition-transform"
              />
            </div>
            <div className="p-3 text-center">
              <span className="text-[11px] font-bold text-[#00BFA5] uppercase tracking-wider block">
                Biểu Trưng Sân Khấu
              </span>
              <p className="text-xs font-semibold text-[#241C16]">
                CHÒI OI ĐÚNG BÀI — Chơi Đúng Điệu, Chuẩn Gu [ Phóng to + ]
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-5 text-sm sm:text-base text-[#3A2D23] leading-relaxed order-1 lg:order-2">
          <div className="text-xs font-bold uppercase tracking-wider text-[#00BFA5]">
            [ Chương 03 · Thông Điệp Thương Hiệu ]
          </div>

          <h2 className="font-folk font-bold text-2xl sm:text-3xl text-[#241C16]">
            Ý Nghĩa Tên Gọi “CHÒI OI ĐÚNG BÀI”
          </h2>

          <p className="font-medium text-[#241C16] text-base sm:text-lg">
            {aboutContent.projectMessage}
          </p>

          <div className="space-y-3 pt-2">
            <div className="p-4 rounded-xl bg-white border border-[#E9D9C3] space-y-1">
              <strong className="text-[#F57200] block text-sm">
                1. “CHÒI OI” — Âm Vang Thán Từ Dân Gian
              </strong>
              <p className="text-xs sm:text-sm text-[#7E6A58]">
                Lấy cảm hứng từ câu cảm thán “Trời ơi!” thân thuộc của người Việt, biến tấu với chữ “Chòi” để gợi ngay về không gian 9 chiếc chòi tre dựng giữa bãi cỏ ngày xuân.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-white border border-[#E9D9C3] space-y-1">
              <strong className="text-[#0F5B47] block text-sm">
                2. “ĐÚNG BÀI” — Chuẩn Điệu Thức & Chuẩn Gu Giới Trẻ
              </strong>
              <p className="text-xs sm:text-sm text-[#7E6A58]">
                Một mặt diễn tả niềm sung sướng khi chòi của mình ăn đúng con bài do Anh Hiệu hô. Mặt khác là tiếng lóng hiện đại của Gen Z khi một tác phẩm chạm đúng cảm xúc và sở thích.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* PROJECT ATTRIBUTION & CONTACT BADGE */}
      <section className="p-8 sm:p-10 rounded-3xl bg-[#241C16] text-[#FAF3E8] space-y-6 text-center border border-[#3A2D23] shadow-md">
        <span className="text-xs font-bold uppercase tracking-widest text-[#E5A866]">
          {OFFICIAL_LINKS.university} · DỰ ÁN TRUYỀN THÔNG VĂN HÓA BÀI CHÒI
        </span>
        <h3 className="font-folk font-black text-xl sm:text-2xl text-white">
          CHÒI OI ĐÚNG BÀI — KẾT NỐI VĂN HÓA DÂN GIAN VỚI THẾ HỆ TRẺ
        </h3>
        <p className="text-xs sm:text-sm text-[#D6C4B0] max-w-2xl mx-auto leading-relaxed">
          Dự án được thực hiện với tinh thần trân trọng sâu sắc di sản văn hóa phi vật thể của dân tộc, ứng dụng hệ thống ấn phẩm sáng tạo và các kênh truyền thông Facebook & TikTok để lan tỏa tình yêu văn hóa dân gian đến cộng đồng.
        </p>

        {/* Contact Info Card */}
        <div className="max-w-xl mx-auto p-5 rounded-2xl bg-white/5 border border-white/10 text-xs sm:text-sm text-[#FAF3E8] space-y-2 text-left">
          <div className="font-bold text-[#F3B200] uppercase tracking-wider text-xs pb-1 border-b border-white/10">
            Thông tin liên hệ:
          </div>
          <p className="flex flex-wrap items-center gap-1.5">
            <span className="text-[#F57200]">▪️</span>
            <strong>Fanpage:</strong>{' '}
            <a href={OFFICIAL_LINKS.facebook} target="_blank" rel="noopener noreferrer" className="text-white hover:text-[#F3B200] hover:underline break-all">
              {OFFICIAL_LINKS.facebook}
            </a>
          </p>
          <p className="flex flex-wrap items-center gap-1.5">
            <span className="text-[#F57200]">▪️</span>
            <strong>TikTok:</strong>{' '}
            <a href={OFFICIAL_LINKS.tiktok} target="_blank" rel="noopener noreferrer" className="text-white hover:text-[#F3B200] hover:underline break-all">
              {OFFICIAL_LINKS.tiktok}
            </a>
          </p>
          <p className="flex flex-wrap items-center gap-1.5">
            <span className="text-[#F57200]">▪️</span>
            <strong>Email:</strong>{' '}
            <a href={`mailto:${OFFICIAL_LINKS.email}`} className="text-[#00BFA5] hover:underline font-semibold">
              {OFFICIAL_LINKS.email}
            </a>
          </p>
          <p className="flex flex-wrap items-center gap-1.5">
            <span className="text-[#F57200]">▪️</span>
            <strong>Số điện thoại:</strong>{' '}
            <strong className="text-white">{OFFICIAL_LINKS.phone}</strong>
            <span className="text-[#D6C4B0]">({OFFICIAL_LINKS.manager})</span>
          </p>
        </div>

        <div className="pt-2 flex flex-wrap items-center justify-center gap-4">
          <a
            href={OFFICIAL_LINKS.facebook}
            target="_blank"
            rel="noopener noreferrer"
            className="px-5 py-2.5 rounded-xl bg-[#1877F2] text-white text-xs font-bold hover:bg-[#1567d3] transition-colors shadow-xs"
          >
            Ghé Fanpage Facebook [ ↗ ]
          </a>
          <a
            href={OFFICIAL_LINKS.tiktok}
            target="_blank"
            rel="noopener noreferrer"
            className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-colors border border-white/20 shadow-xs"
          >
            Xem Kênh TikTok [ ↗ ]
          </a>
        </div>
      </section>
    </div>
  );
};
