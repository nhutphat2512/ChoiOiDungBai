import React from 'react';

const places = [
  {
    id: 'quy-nhon',
    vi: { region: 'Bình Định · Quy Nhơn', title: 'Bài Chòi Bình Định', time: 'Tối thứ Sáu & thứ Bảy hằng tuần', location: 'Khu vực Quảng trường Nguyễn Tất Thành, Quy Nhơn' },
    en: { region: 'Bình Định · Quy Nhơn', title: 'Bài Chòi in Bình Định', time: 'Friday & Saturday evenings', location: 'Nguyễn Tất Thành Square area, Quy Nhơn' },
  },
  {
    id: 'hoi-an',
    vi: { region: 'Quảng Nam · Hội An', title: 'Bài Chòi Hội An', time: 'Mỗi tối từ 19h00', location: 'Phố cổ Hội An, gần sông Hoài · khu vực An Hội' },
    en: { region: 'Quảng Nam · Hội An', title: 'Bài Chòi in Hội An', time: 'Every evening from 19:00', location: 'Hội An Ancient Town, by the Hoài River · An Hội area' },
  },
];

export function FestivalVisits({ lang }: { lang: 'vi' | 'en' }) {
  const vi = lang === 'vi';
  return (
    <section aria-labelledby="festival-visits-title" className="space-y-6">
      <div className="max-w-2xl">
        <h3 id="festival-visits-title" className="font-folk text-2xl sm:text-3xl font-bold text-[#0A3C2E] dark:text-[#FFF3CE]">{vi ? 'Thời gian & địa điểm' : 'When & where'}</h3>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
        {places.map(place => {
          const copy = place[lang];
          return (
            <article key={place.id} className="relative overflow-hidden rounded-3xl border border-[#E2CCA2] dark:border-[#315745] bg-[#FFF3CE]/45 dark:bg-[#10241B] p-6 sm:p-8 flex flex-col gap-5">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-2 min-w-0">
                  <p className="text-xs font-semibold text-[#567361] dark:text-[#A9C5B7]">{copy.region}</p>
                  <h4 className="font-folk text-xl sm:text-2xl font-bold text-[#0A3C2E] dark:text-[#FFF3CE]">{copy.title}</h4>
                </div>
              </div>
              <dl className="space-y-4 text-sm">
                <div><dt className="text-xs text-[#567361] dark:text-[#A9C5B7] mb-1">{vi ? 'Thời gian' : 'Time'}</dt><dd className="font-bold text-[#0A3C2E] dark:text-[#FFF3CE]">{copy.time}</dd></div>
                <div><dt className="text-xs text-[#567361] dark:text-[#A9C5B7] mb-1">{vi ? 'Địa điểm' : 'Location'}</dt><dd className="flex gap-2 text-[#284436] dark:text-[#D1E6DC] leading-relaxed">{copy.location}</dd></div>
              </dl>
            </article>
          );
        })}
      </div>
      <p className="text-xs sm:text-sm leading-relaxed text-[#567361] dark:text-[#A9C5B7]">{vi ? '*Lịch và địa điểm có thể thay đổi tùy theo điều kiện địa phương, thời tiết hoặc chương trình tổ chức.*' : '*Times and locations may change with local conditions, weather or event programmes.*'}</p>
    </section>
  );
}
