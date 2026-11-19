import React, { useState } from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { ColorSwatchCard } from '../ColorSwatchCard.tsx';
import { LightboxItem } from '../LightboxModal.tsx';
import { OFFICIAL_LINKS } from '../../data/initialData.ts';

interface BrandIdentityViewProps {
  onOpenLightbox: (item: LightboxItem) => void;
}

export const BrandIdentityView: React.FC<BrandIdentityViewProps> = ({ onOpenLightbox }) => {
  const { colorSwatches } = useApp();
  const [activeSection, setActiveSection] = useState<'all' | 'logo' | 'color' | 'keyvisual' | 'social' | 'elements'>('all');

  const brandShowcaseItems = [
    {
      id: 'logo-official-png',
      title: 'Biểu Trưng Logo Chính Thức (Logo.png)',
      category: 'logo',
      categoryLabel: 'Logo Hệ Thống',
      image: '/Logo.png',
      description:
        'Biểu trưng logo chính thức của dự án “CHÒI OI ĐÚNG BÀI” từ file gốc Logo.png. Nét bút thư pháp chắc khỏe, uốn lượn kết hợp cùng hình tượng mái chòi tranh dân gian tạo nên dấu ấn thị giác độc bản.',
      dimensions: '1920 x 1080 px',
      socialLink: OFFICIAL_LINKS.facebook,
      details: [
        'File gốc: Logo.png — Giữ nguyên 100% tỷ lệ và đường nét của nhóm',
        'Hình tượng: Mái nhà chòi dân gian với rui mè tre mộc mạc',
        'Kiểu chữ: Thư pháp phóng khoáng gợi liên tưởng câu thai điệu hát',
        'Ứng dụng: Nhận diện chính trên toàn bộ ấn phẩm và hệ sinh thái đa kênh',
      ],
    },
    {
      id: 'key-visual-master',
      title: 'Key Visual Trung Tâm — Biểu Trưng Hội Chòi',
      category: 'keyvisual',
      categoryLabel: 'Key Visual',
      image: '/assets/aistudio/1_e5ff9299.png',
      description:
        'Tác phẩm trung tâm của dự án với thiết kế sân khấu chòi xuân: mái ngói phủ chất liệu mành tre xanh, khung cổng vòm vàng cam, khóm trúc xanh, dải thẻ bài quả trám và dòng chữ “CHÒI OI ĐÚNG BÀI!” đặt trên nền chiếu cói dệt tay.',
      dimensions: '3840 x 2160 px (4K)',
      socialLink: OFFICIAL_LINKS.facebook,
      details: [
        'Chất liệu chính: Chiếu cói miền Trung, mành tre dệt, giấy điệp',
        'Bố cục: Đối xứng vững chãi lấy cảm hứng từ cấu trúc đình chòi',
        'Màu sắc: Hòa sắc 5 màu truyền thống rực rỡ ngày xuân',
      ],
    },
    {
      id: 'logo-official-board',
      title: 'Hệ Thống Khảo Sát Logo (Nền Sáng & Nền Tối)',
      category: 'logo',
      categoryLabel: 'Logo Hệ Thống',
      image: '/assets/aistudio/5_c2034da5.png',
      description:
        'Bảng trình diễn cấu trúc tương phản âm bản (nền đen) và dương bản (nền trắng), đảm bảo tính ứng dụng linh hoạt trên đa dạng chất liệu in ấn và hiển thị số.',
      dimensions: '1920 x 1080 px',
      socialLink: OFFICIAL_LINKS.facebook,
      details: [
        'Độ tương phản: Đạt chuẩn thẩm mỹ và khả năng nhận diện cao',
        'Âm bản & Dương bản: Thích nghi trên mọi nền màu',
        'Bảo chứng thương hiệu: Ngành Truyền thông đa phương tiện',
      ],
    },
    {
      id: 'brand-guide-sheet',
      title: 'Bảng Quy Chuẩn Nhận Diện & Nghiên Cứu Kiến Trúc',
      category: 'elements',
      categoryLabel: 'Quy Chuẩn',
      image: '/assets/aistudio/2_fcc61f60.png',
      description:
        'Tài liệu nghiên cứu toàn diện kết hợp bản vẽ kỹ thuật nhà chòi 2D, tỷ lệ cổ ngũ sắc, vách mành tre, hoa văn sóng nước vảy ốc, cùng các tài liệu khảo cứu trang sức khảm xà cừ và tranh dân gian Kỳ Lân nghê hí.',
      dimensions: '1920 x 1080 px',
      socialLink: OFFICIAL_LINKS.facebook,
      details: [
        'Hệ thống màu chuẩn: 5 mã màu gốc được chọn lọc từ văn hóa',
        'Bản vẽ kỹ thuật: Tỷ lệ kiến trúc nhà chòi và vách mành tre',
        'Khảo cứu hoa văn: Họa tiết sóng nước, gốm sứ và trang sức truyền thống',
      ],
    },
    {
      id: 'social-kit',
      title: 'Bộ Nhận Diện Mạng Xã Hội: Avatar & Facebook Cover',
      category: 'social',
      categoryLabel: 'Mạng Xã Hội',
      image: '/assets/aistudio/7_7b9ca865.png',
      description:
        'Hệ thống Avatar vuông và ảnh bìa Facebook Cover Fanpage mang dấu ấn bản quyền Trường Đại học FPT, quy tụ dàn nhân vật Anh Hiệu, Chị Hiệu và người chơi chòi trong không gian lễ hội tươi vui.',
      dimensions: 'Cover: 1640 x 624 px / Avatar: 800 x 800 px',
      socialLink: OFFICIAL_LINKS.facebook,
      details: [
        'Avatar: Biểu trưng mái chòi cách điệu trên nền chiếu cói',
        'Facebook Cover: Dàn nhân vật diễu hành mừng hội xuân',
        'Đơn vị đồng hành: Trường Đại học FPT',
      ],
    },
    {
      id: 'graphic-elements',
      title: 'Bộ Thành Phần Đồ Họa & Họa Tiết Trang Trí (Elements Kit)',
      category: 'elements',
      categoryLabel: 'Họa Tiết',
      image: '/assets/aistudio/9_923bb599.png',
      description:
        'Hệ thống Graphic Elements dạng mô-đun được tách lọc từ các chi tiết dân gian: đường diềm sóng nước uốn lượn, khung chòi tranh, dải thừng đan cói, khóm trúc xanh và hoa văn quả trám trang sức truyền thống.',
      dimensions: '1920 x 1080 px',
      socialLink: OFFICIAL_LINKS.facebook,
      details: [
        'Viền trang trí: Họa tiết vảy ốc, sóng nước và dải cờ hội',
        'Yếu tố thiên nhiên: Khóm trúc xanh biểu trưng làng quê',
        'Mô-đun ứng dụng: Dễ dàng mở rộng cho ấn phẩm in ấn và digital',
      ],
    },
    {
      id: 'logo-presentation-alt',
      title: 'Bản Trình Diễn Logo Biểu Trưng Chi Tiết',
      category: 'logo',
      categoryLabel: 'Logo',
      image: '/assets/aistudio/6_7a650c33.png',
      description:
        'Khảo sát chi tiết cấu trúc đường nét của logo trên các chất liệu in ấn, đảm bảo tính nhận diện sắc nét kể cả khi thu nhỏ hay phóng to trên các ấn phẩm cỡ lớn.',
      dimensions: '1920 x 1080 px',
      socialLink: OFFICIAL_LINKS.facebook,
      details: [
        'Khả năng hiển thị: Thích ứng hoàn hảo trên mọi kích thước',
        'Độ tương phản: Đạt chuẩn thẩm mỹ mỹ thuật truyền thông',
        'Tính nguyên bản: Giữ nguyên 100% bản vẽ của nhóm đồ án',
      ],
    },
  ];

  const filteredItems =
    activeSection === 'all'
      ? brandShowcaseItems
      : brandShowcaseItems.filter(item => item.category === activeSection);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-16">
      {/* HEADER SECTION (Zero icons) */}
      <section className="text-center space-y-4 max-w-3xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F57200]/10 border border-[#F57200]/25 text-[#F57200] text-xs font-bold tracking-wide">
          <span>[ TRIỂN LÃM THIẾT KẾ TRỰC TUYẾN ]</span>
        </div>

        <h1 className="font-folk font-black text-3xl sm:text-4xl lg:text-5xl text-[#241C16] tracking-tight leading-tight">
          Bộ Nhận Diện Thương Hiệu <br />
          <span className="text-[#F57200]">“CHÒI OI ĐÚNG BÀI”</span>
        </h1>

        <p className="text-base text-[#5C4A3C] leading-relaxed">
          Không gian trưng bày toàn bộ hệ thống nhận diện thị giác chính thức của thương hiệu: từ logo gốc (Logo.png), bảng màu chuẩn, chất liệu chiếu cói thủ công cho đến các ứng dụng mạng xã hội.
        </p>

        {/* Filter buttons */}
        <div className="pt-4 flex flex-wrap items-center justify-center gap-2">
          {[
            { id: 'all', label: 'Tất cả hạng mục' },
            { id: 'keyvisual', label: 'Key Visual' },
            { id: 'logo', label: 'Logo Chính (Logo.png)' },
            { id: 'color', label: 'Bảng màu ngũ sắc' },
            { id: 'social', label: 'Mạng xã hội' },
            { id: 'elements', label: 'Họa tiết & Chất liệu' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveSection(tab.id as any)}
              className={`px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                activeSection === tab.id
                  ? 'bg-[#F57200] text-white shadow-sm'
                  : 'bg-white text-[#5C4A3C] border border-[#E9D9C3] hover:bg-[#FAF3E8]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </section>

      {/* BRAND COLOR PALETTE SECTION */}
      {(activeSection === 'all' || activeSection === 'color') && (
        <section className="space-y-6 pt-4">
          <div className="border-b border-[#E9D9C3] pb-4">
            <span className="text-xs font-bold uppercase tracking-wider text-[#F57200]">
              Hệ Màu Chuẩn Dân Gian Hiện Đại
            </span>
            <h2 className="font-folk font-black text-2xl sm:text-3xl text-[#241C16] mt-1">
              Bảng Màu Nhận Diện Dự Án
            </h2>
            <p className="text-xs sm:text-sm text-[#7E6A58] mt-1">
              5 gam màu di sản mang ý nghĩa sâu sắc về văn hóa miền Trung và hội chơi xuân. Nhấn vào mã HEX để sao chép nhanh.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
            {colorSwatches.map(swatch => (
              <ColorSwatchCard key={swatch.hex} swatch={swatch} />
            ))}
          </div>
        </section>
      )}

      {/* EXHIBITION ASSETS GRID */}
      {activeSection !== 'color' && (
        <section className="space-y-8">
          <div className="border-b border-[#E9D9C3] pb-4">
            <span className="text-xs font-bold uppercase tracking-wider text-[#0F5B47]">
              Triển Lãm Ấn Phẩm Gốc
            </span>
            <h2 className="font-folk font-black text-2xl sm:text-3xl text-[#241C16] mt-1">
              Tác Phẩm & Ứng Dụng Nhận Diện
            </h2>
            <p className="text-xs sm:text-sm text-[#7E6A58] mt-1">
              Nhấn vào bất kỳ ấn phẩm nào để phóng to xem chi tiết ở độ phân giải gốc hoặc liên kết đến Facebook/TikTok.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {filteredItems.map(item => (
              <div
                key={item.id}
                className="group rounded-3xl bg-white border border-[#E9D9C3] overflow-hidden shadow-xs hover:shadow-xl transition-all flex flex-col justify-between"
              >
                {/* Image showcase area */}
                <div
                  onClick={() =>
                    onOpenLightbox({
                      title: item.title,
                      image: item.image,
                      description: item.description,
                      categoryLabel: item.categoryLabel,
                      dimensions: item.dimensions,
                      socialLink: item.socialLink,
                    })
                  }
                  className="relative aspect-16/10 w-full bg-[#FAF3E8] p-4 flex items-center justify-center cursor-zoom-in overflow-hidden border-b border-[#F1E4D4]"
                >
                  <img
                    src={item.image}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-300"
                  />

                  {/* Overlay badge */}
                  <div className="absolute top-3 left-3 px-3 py-1 rounded-lg text-xs font-bold bg-white/90 text-[#241C16] border border-[#E9D9C3] shadow-xs">
                    {item.categoryLabel}
                  </div>

                  <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-lg bg-black/70 text-white text-xs font-bold opacity-0 group-hover:opacity-100 transition-opacity">
                    [ Phóng to + ]
                  </div>
                </div>

                {/* Details area */}
                <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                  <div className="space-y-2">
                    <h3 className="font-folk font-bold text-xl text-[#241C16]">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#7E6A58] leading-relaxed">
                      {item.description}
                    </p>
                  </div>

                  {/* Bullet points */}
                  {item.details && (
                    <div className="pt-2 border-t border-[#F1E4D4] space-y-1.5 text-xs text-[#5C4A3C]">
                      {item.details.map((detail, idx) => (
                        <p key={idx} className="flex items-start gap-2">
                          <span className="text-[#F57200] font-bold mt-0.5">•</span>
                          <span>{detail}</span>
                        </p>
                      ))}
                    </div>
                  )}

                  {/* Footer actions */}
                  <div className="pt-3 border-t border-[#F1E4D4] flex items-center justify-between text-xs text-[#A89482]">
                    <span className="font-mono">{item.dimensions}</span>
                    <div className="flex items-center gap-2">
                      <a
                        href={item.socialLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-bold text-[#1877F2] hover:underline"
                      >
                        [ Fanpage ↗ ]
                      </a>
                      <button
                        onClick={() =>
                          onOpenLightbox({
                            title: item.title,
                            image: item.image,
                            description: item.description,
                            categoryLabel: item.categoryLabel,
                            dimensions: item.dimensions,
                            socialLink: item.socialLink,
                          })
                        }
                        className="text-xs font-bold text-[#F57200] hover:text-[#D96100] cursor-pointer"
                      >
                        [ Xem chi tiết ]
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* DESIGN CONSTITUTION STATEMENT */}
      <section className="p-8 rounded-2xl bg-[#FFF9F0] border border-[#E9D9C3] space-y-3">
        <h3 className="font-folk font-bold text-lg text-[#241C16]">
          Nguyên Tắc Thiết Kế Của Nhóm Đồ Án
        </h3>
        <p className="text-xs sm:text-sm text-[#5C4A3C] leading-relaxed">
          Toàn bộ nhận diện thương hiệu sử dụng 100% hình ảnh tham chiếu và ấn phẩm gốc do nhóm tốt nghiệp Ngành Truyền thông đa phương tiện sáng tạo. Giữ nguyên file Logo.png, không can thiệp sửa đổi logo, không dùng hình minh họa AI không thuộc dự án, gìn giữ trọn vẹn chất liệu thủ công chiếu cói, đan lát mây tre và hoa văn dân gian truyền thống.
        </p>
      </section>
    </div>
  );
};
