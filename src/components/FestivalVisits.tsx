import React from 'react';
import { CalendarDays, Clock3, MapPin, ArrowUpRight } from 'lucide-react';

const places = [
  {
    id: 'quy-nhon',
    vi: { region: 'Bình Định · Quy Nhơn', title: 'Bài Chòi Bình Định', time: 'Tối thứ Sáu & thứ Bảy hằng tuần', location: 'Khu vực Quảng trường Nguyễn Tất Thành, Quy Nhơn', detail: 'Không gian gặp gỡ những làn điệu hô thai và sinh hoạt văn hóa dân gian miền đất võ.' },
    en: { region: 'Bình Định · Quy Nhơn', title: 'Bài Chòi in Bình Định', time: 'Friday & Saturday evenings', location: 'Nguyễn Tất Thành Square area, Quy Nhơn', detail: 'Discover traditional chants and the shared spirit of a local folk gathering.' },
    source: 'https://nhabaobinhdinh.org.vn/vi/news/doi-song-bao-chi/ky-niem-50-ngay-giai-phong-quy-nhon-binh-dhinh-tp-quy-nhon-to-chuc-nhieu-hoat-dong-van-hoa-nghe-thuat-dac-sac-203.html',
    icon: CalendarDays,
  },
  {
    id: 'hoi-an',
    vi: { region: 'Quảng Nam · Hội An', title: 'Bài Chòi Hội An', time: 'Mỗi tối từ 19h00', location: 'Phố cổ Hội An, gần sông Hoài · khu vực An Hội', detail: 'Dừng chân bên dòng sông Hoài, lắng nghe câu hát và hòa vào không khí hội giữa lòng phố cổ.' },
    en: { region: 'Quảng Nam · Hội An', title: 'Bài Chòi in Hội An', time: 'Every evening from 19:00', location: 'Hội An Ancient Town, by the Hoài River · An Hội area', detail: 'Pause by the Hoài River to enjoy the chants and the festive atmosphere of the old town.' },
    source: 'https://www.hoianworldheritage.org.vn/vi/news/Du-lich-Hoi-An/hoi-an-mo-lai-hoat-dong-huong-dan-tham-quan-khu-pho-co-va-lang-nghe-2019.hwh',
    icon: Clock3,
  },
];

export function FestivalVisits({ lang }: { lang: 'vi' | 'en' }) {
  const vi = lang === 'vi';
  return (
    <section aria-labelledby="festival-visits-title" className="space-y-6">
      <div className="max-w-2xl space-y-3">
        <p className="text-xs font-bold tracking-widest uppercase text-[#0D7E5E] dark:text-[#1BD4AB]">{vi ? 'Hẹn gặp tại hội' : 'Meet at the festival'}</p>
        <h3 id="festival-visits-title" className="font-folk text-2xl sm:text-3xl font-bold text-[#0A3C2E] dark:text-[#FFF3CE]">{vi ? 'Thời gian & địa điểm' : 'When & where'}</h3>
        <p className="text-sm leading-relaxed text-[#284436] dark:text-[#D1E6DC]">{vi ? 'Từ câu hát trên màn hình đến không gian hội ngoài đời — ghé thăm hai điểm hẹn văn hóa Bài Chòi.' : 'From chants on screen to a live gathering — explore two places to experience Bài Chòi.'}</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
        {places.map(place => {
          const copy = place[lang];
          const Icon = place.icon;
          return (
            <article key={place.id} className="relative overflow-hidden rounded-3xl border border-[#E2CCA2] dark:border-[#315745] bg-[#FFF3CE]/45 dark:bg-[#10241B] p-6 sm:p-8 flex flex-col gap-5">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-2 min-w-0">
                  <p className="text-xs font-semibold text-[#567361] dark:text-[#A9C5B7]">{copy.region}</p>
                  <h4 className="font-folk text-xl sm:text-2xl font-bold text-[#0A3C2E] dark:text-[#FFF3CE]">{copy.title}</h4>
                </div>
                <span className="shrink-0 p-3 rounded-2xl bg-[#0D7E5E]/10 dark:bg-[#1BD4AB]/10 text-[#0D7E5E] dark:text-[#1BD4AB]"><Icon size={24} aria-hidden="true" /></span>
              </div>
              <dl className="space-y-4 text-sm">
                <div><dt className="text-xs text-[#567361] dark:text-[#A9C5B7] mb-1">{vi ? 'Thời gian tham khảo' : 'Indicative schedule'}</dt><dd className="font-bold text-[#0A3C2E] dark:text-[#FFF3CE]">{copy.time}</dd></div>
                <div><dt className="text-xs text-[#567361] dark:text-[#A9C5B7] mb-1">{vi ? 'Địa điểm' : 'Location'}</dt><dd className="flex gap-2 text-[#284436] dark:text-[#D1E6DC] leading-relaxed"><MapPin size={17} className="shrink-0 mt-0.5" aria-hidden="true" />{copy.location}</dd></div>
              </dl>
              <p className="text-sm leading-relaxed text-[#284436] dark:text-[#D1E6DC]">{copy.detail}</p>
              <a href={place.source} target="_blank" rel="noopener noreferrer" className="mt-auto inline-flex items-center gap-1 self-start text-xs font-semibold underline underline-offset-4 text-[#0D7E5E] dark:text-[#1BD4AB] focus-visible:outline-2 focus-visible:outline-offset-4">{vi ? 'Thông tin tham khảo' : 'Schedule reference'}<ArrowUpRight size={14} aria-hidden="true" /><span className="sr-only"> — {copy.title}</span></a>
            </article>
          );
        })}
      </div>
      <p className="text-xs sm:text-sm leading-relaxed text-[#567361] dark:text-[#A9C5B7]">{vi ? 'Lịch và địa điểm có thể thay đổi tùy theo điều kiện địa phương, thời tiết hoặc chương trình tổ chức. Bạn nên kiểm tra thông báo tại địa phương trước khi đến. Tên Bình Định và Quảng Nam được dùng theo không gian văn hóa của dự án.' : 'Times and locations may change with local conditions, weather or event programmes. Please check local announcements before visiting. Bình Định and Quảng Nam refer to the cultural regions presented by this project.'}</p>
    </section>
  );
}
