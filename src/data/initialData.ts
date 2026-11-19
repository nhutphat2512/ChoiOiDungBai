import {
  AboutContent,
  CharacterItem,
  ColorSwatch,
  MerchItem,
  Publication,
  SiteContent,
  SocialPost,
  TeamPhotoItem,
} from '../types/index.ts';

export const OFFICIAL_LINKS = {
  facebook: 'https://www.facebook.com/ChoiOiDungBai/',
  tiktok: 'https://www.tiktok.com/@choioidungbai_',
  email: 'choioidungbai@gmail.com',
  phone: '0379850568',
  manager: 'Thùy Linh - Quản lý dự án',
  projectName: 'CHÒI OI ĐÚNG BÀI',
  tagline: 'Giới thiệu và truyền thông nghệ thuật Bài Chòi Trung Bộ trên nền tảng số.',
  university: 'Dự Án Văn Hóa Dân Gian',
  faculty: 'Truyền thông đa phương tiện',
  field: 'Dự án Truyền thông Văn hóa Bài Chòi',
  logoUrl: '/assets/aistudio/Ba_n_sao_cu_a_CHO_I_OI__U_NG_BA_I__4__9e385fb2.png',
};

// Exact 5 cultural swatches from brand guide: #0D7E5E, #1BD4AB, #FFF3CE, #F2DE00, #FF7E00
export const COLOR_SWATCHES: ColorSwatch[] = [
  {
    name: 'Cam Hội Chòi',
    subname: 'Festival Orange',
    hex: '#FF7E00',
    textColor: '#FFFFFF',
    meaning: 'Lấy cảm hứng từ sắc đèn lồng và bầu không khí sinh hoạt cộng đồng của hội Bài Chòi mùa xuân.',
    application: 'Màu nhấn chủ đạo, nút kêu gọi hành động (CTA), viền hoa văn, trang phục nhân vật.',
  },
  {
    name: 'Vàng Đèn Lồng',
    subname: 'Lantern Yellow',
    hex: '#F2DE00',
    textColor: '#18241C',
    meaning: 'Sắc vàng đặc trưng của phố cổ Hội An, ánh đèn bên sông Hoài và thẻ tre truyền thống.',
    application: 'Họa tiết đan lát, thẻ bài quả trám, điểm sáng trang trí.',
  },
  {
    name: 'Xanh Ngọc Sáng',
    subname: 'Mint Turquoise',
    hex: '#1BD4AB',
    textColor: '#0A2218',
    meaning: 'Tông màu tre non kết hợp cùng sắc nước sông Hoài, tạo sự cân bằng thị giác trên nền tảng số.',
    application: 'Mái chòi cách điệu, dải lụa trang trí, thẻ bài số hóa.',
  },
  {
    name: 'Xanh Trúc Đậm',
    subname: 'Deep Bamboo Jade',
    hex: '#0D7E5E',
    textColor: '#FFFFFF',
    meaning: 'Gợi nhắc chất liệu tre nứa trong kiến trúc chòi dân gian vùng Trung Bộ.',
    application: 'Khung viền kiến trúc chòi, thanh điều hướng, typography điểm nhấn.',
  },
  {
    name: 'Vàng Kem Nan Tre',
    subname: 'Warm Bamboo Cream',
    hex: '#FFF3CE',
    textColor: '#0D7E5E',
    meaning: 'Tông ngà của nan tre, chiếu cói và giấy điệp truyền thống giúp văn bản dễ đọc.',
    application: 'Nền web chế độ sáng, nền thẻ bài, họa tiết nan tre đan lát.',
  },
];

export const INITIAL_ABOUT_CONTENT: AboutContent = {
  headline: 'Giới thiệu nghệ thuật Bài Chòi Trung Bộ thông qua thiết kế thị giác và tương tác số',
  baiChoiHeritage:
    'Ngày 07/12/2017, Nghệ thuật Bài Chòi Trung Bộ Việt Nam được UNESCO ghi danh là Di sản Văn hóa Phi vật thể đại diện của nhân loại. Đây là loại hình nghệ thuật tổng hợp kết hợp âm nhạc, thơ ca, diễn xướng dân gian và sinh hoạt cộng đồng.',
  culturalValue:
    'Mỗi canh Bài Chòi là không gian giao lưu văn hóa qua các câu thai lục bát, điệu lý và vè đối đáp của Anh Hiệu, Chị Hiệu. Nội dung câu hô phản ánh đời sống sinh hoạt, kinh nghiệm dân gian và tinh thần gắn kết xóm làng.',
  groupMotivation:
    'Xuất phát từ thực tế nhiều bạn trẻ ít có điều kiện tiếp cận trực tiếp sân chơi Bài Chòi truyền thống, nhóm thực hiện dự án xây dựng hệ thống tư liệu trực quan, bộ nhận diện đồ họa và nền tảng tương tác trực tuyến.',
  youthMission:
    'Mục tiêu của dự án là hỗ trợ người xem nắm bắt khái quát lịch sử, luật chơi và trải nghiệm mô phỏng không gian Bài Chòi Hội An một cách khoa học, rõ ràng và dễ tiếp cận.',
  projectMessage:
    'Tên gọi “CHÒI OI ĐÚNG BÀI” kết hợp câu cảm thán quen thuộc trong giao tiếp miền Trung với cụm từ “Đúng bài” — vừa chỉ thao tác bốc trúng quân bài quy định trong ván chơi, vừa tạo dấu ấn nhận diện gần gũi với khán giả trẻ.',
  modernApproach:
    'Thông qua việc chuẩn hóa ấn phẩm truyền thông, sản xuất bộ vật phẩm lưu niệm (merchandise) và phát triển mô phỏng 3D trên trình duyệt, dự án từng bước mở rộng kênh tiếp cận di sản trên các nền tảng số.',
};

export const INITIAL_CHARACTERS: CharacterItem[] = [
  {
    id: 'char-anh-hieu',
    name: 'Anh Hiệu',
    title: 'Người Điều Hành Canh Chòi',
    role: 'Người hô Bài Chòi chính & dẫn dắt cuộc chơi',
    image: '/assets/aistudio/Ba_n_sao_cu_a_CHO_I_OI__U_NG_BA_I__2__0059d331.png',
    sketchImage: '/assets/aistudio/3_7f34a8fb.png',
    personality: 'Hoạt bát, ứng biến ngôn từ linh hoạt, nắm vững các làn điệu hô thai và vè dân gian.',
    story:
      'Đứng tại chòi trung tâm với ống thẻ tre trên tay, Anh Hiệu thực hiện nghi thức xóc ống thẻ, rút quân bài và hô câu thai gợi ý để người chơi tại các chòi đối chiếu kết quả.',
    signatureSong: 'Gió đưa bụi chuối sau hè / Nghe hô Bài Chòi mời ghé cùng chơi!',
    prop: 'Ống thẻ tre nẹp đỏ, micro cầm tay, khăn đóng cách điệu',
    tag: 'Chủ khảo diễn xướng',
    socialLink: 'https://www.tiktok.com/@choioidungbai_',
  },
  {
    id: 'char-chi-hieu',
    name: 'Chị Hiệu',
    title: 'Người Đồng Diễn Xướng',
    role: 'Người đồng diễn xướng & hòa giọng đối đáp',
    image: '/assets/aistudio/Ba_n_sao_cu_a_CHO_I_OI__U_NG_BA_I__3__a36ea88b.png',
    personality: 'Duyên dáng, khéo léo trong từng điệu lý, phối hợp nhịp nhàng cùng Anh Hiệu giữ nhịp sân chơi.',
    story:
      'Đồng hành cùng Anh Hiệu trong tà áo truyền thống, Chị Hiệu tham gia đối đáp câu thai, giao lưu với các chòi chơi và trao cờ hiệu khi có người thắng cuộc.',
    signatureSong: 'Bài Chòi ai khéo đặt ra / Nghe hô một tiếng cả nhà cùng vui!',
    prop: 'Thẻ bài hoa văn quả trám, quạt lụa, dải thắt lưng đỏ',
    tag: 'Giọng ca hội xuân',
    socialLink: 'https://www.tiktok.com/@choioidungbai_',
  },
  {
    id: 'char-ban-tre',
    name: 'Người Chơi Trẻ',
    title: 'Khán Giả & Người Tham Gia',
    role: 'Khách ngồi chòi & người tương tác trải nghiệm',
    image: '/assets/aistudio/8_96865823.png',
    personality: 'Chủ động tìm hiểu luật chơi, quan sát thẻ bài và tham gia tương tác tại hội chòi.',
    story:
      'Đại diện cho nhóm khán giả trẻ lần đầu tham gia trải nghiệm Bài Chòi, cầm trên tay bộ 3 thẻ bài gỗ, lắng nghe câu thai và gõ mõ báo hiệu khi trúng đủ 3 quân.',
    signatureSong: 'Chòi oi đúng bài — trải nghiệm dân gian dễ hiểu!',
    prop: 'Bộ thẻ bài cầm tay, mõ tre báo hiệu',
    tag: 'Người tham gia',
    socialLink: 'https://www.tiktok.com/@choioidungbai_',
  },
  {
    id: 'char-nghe-nhan-mo',
    name: 'Người Gõ Mõ & Giữ Nhịp',
    title: 'Nhạc Công Dân Gian',
    role: 'Giữ nhịp điệu trống mõ & xác nhận trúng thưởng',
    image: '/assets/aistudio/8_96865823.png',
    personality: 'Điềm đạm, chuẩn xác về tiết tấu, giữ vai trò điều phối âm thanh cho toàn bộ hội chơi.',
    story:
      'Âm thanh mõ tre và trống hội là tín hiệu mở đầu và kết thúc mỗi lượt rút thẻ. Khi có chòi đủ 3 thẻ trùng khớp, bác gõ mõ vang lên ba hồi xác nhận trao cờ.',
    signatureSong: 'Cắc cùm cum — chòi nào trúng bài bước ra lãnh cờ!',
    prop: 'Chiếc mõ gỗ mít và dùi gõ bọc vải',
    tag: 'Giữ nhịp diễn xướng',
    socialLink: 'https://www.facebook.com/ChoiOiDungBai',
  },
];

export const INITIAL_PUBLICATIONS: Publication[] = [];

export const INITIAL_TEAM_GALLERY: TeamPhotoItem[] = [];

export const INITIAL_MERCHANDISE: MerchItem[] = [
  {
    id: 'merch-cards',
    name: 'Bộ Thẻ Bài Chòi Phiên Bản Dự Án (30 Quân)',
    category: 'Vật phẩm trò chơi',
    price: 'Trưng bày & Trải nghiệm',
    material: 'Giấy mỹ thuật bồi cứng, cán mờ chống ẩm',
    image: '/assets/aistudio/The__ba_i_41bf6241.png',
    description: 'Bộ 30 quân bài chia đều 3 pho Văn – Vạn – Sách, thiết kế lại minh họa rõ nét kèm bảng hướng dẫn luật chơi tóm tắt.',
    badge: 'Sản phẩm chính',
  },
  {
    id: 'merch-totebag',
    name: 'Ấn Phẩm Túi Vải & Họa Tiết Nan Tre',
    category: 'Phụ kiện ứng dụng',
    price: 'Bộ nhận diện nhóm',
    material: 'Vải Canvas mộc định lượng 12oz, in lụa 5 màu',
    image: '/assets/aistudio/1_e5ff9299.png',
    description: 'Ứng dụng Key Visual mái chòi và họa tiết quả trám trên túi vải sử dụng hằng ngày, góp phần tăng độ nhận diện dự án.',
    badge: 'Merchandise',
  },
  {
    id: 'merch-standee',
    name: 'Bộ Mô Hình & Sticker Anh Hiệu – Chị Hiệu',
    category: 'Quà tặng sự kiện',
    price: 'Quà tặng tương tác',
    material: 'Acrylic cắt laser & Decal PVC chống nước',
    image: '/assets/aistudio/8_96865823.png',
    description: 'Bộ nhân vật minh họa dùng làm quà tặng cho người tham gia mini-game Bài Chòi tại các buổi triển lãm và giới thiệu dự án.',
    badge: 'Sự kiện',
  },
  {
    id: 'merch-kit',
    name: 'Sổ Tay Quy Chuẩn & Bộ Thẻ Thông Tin Di Sản',
    category: 'Tài liệu trưng bày',
    price: 'Tài liệu hội đồng',
    material: 'Giấy Couche / Kraft thân thiện môi trường',
    image: '/assets/aistudio/2_fcc61f60.png',
    description: 'Tổng hợp thông tin lịch sử Bài Chòi, luật chơi 4 bước và bảng quy chuẩn màu sắc – họa tiết của dự án Chòi Oi Đúng Bài.',
    badge: 'Tư liệu',
  },
];

export const INITIAL_SITE_CONTENT: SiteContent = {
  hero: {
    badge: 'Di sản UNESCO 2017 · Nghệ thuật Bài Chòi Trung Bộ',
    titleLine1: 'CHÒI OI',
    titleLine2: 'ĐÚNG BÀI',
    slogan: 'Giới thiệu nghệ thuật dân gian Bài Chòi trên nền tảng số và đồ họa đương đại.',
    desc: 'Dự án truyền thông văn hóa hệ thống hóa kiến thức nền tảng về Bài Chòi Trung Bộ — Di sản văn hóa phi vật thể đại diện của nhân loại (UNESCO, 2017), kết hợp bộ nhận diện thị giác, tư liệu luật chơi và không gian mô phỏng 3D.',
    leftCharacterImg: '/assets/aistudio/anh_hieu_balanced.png',
    rightCharacterImg: '/assets/aistudio/chi_hieu_balanced.png',
    logoImg: '/assets/aistudio/Ba_n_sao_cu_a_CHO_I_OI__U_NG_BA_I__4__9e385fb2.png',
  },
  heritage: {
    badge: 'Phần 1 · Di Sản Văn Hóa Phi Vật Thể UNESCO (2017)',
    title: 'NGHỆ THUẬT BÀI CHÒI TRUNG BỘ',
    subtitle: 'Tổng quan lịch sử, giá trị được UNESCO ghi danh và quy trình luật chơi Bài Chòi truyền thống.',
    unescoYear: '07/12/2017',
    unescoTitle: 'Ghi danh Di sản Văn hóa Phi vật thể đại diện của nhân loại',
    unescoSummary:
      'Ngày 07/12/2017, UNESCO đã chính thức ghi danh “Nghệ thuật Bài Chòi Trung Bộ Việt Nam” (tại 9 tỉnh, thành phố miền Trung từ Quảng Bình đến Bình Thuận) vào danh sách Di sản Văn hóa Phi vật thể đại diện của nhân loại.',
    pillars: [
      {
        step: '01',
        title: 'Không gian hội chơi',
        desc: 'Người dự hội ngồi trong chòi tre để theo dõi cuộc chơi. Cách dựng chòi và bố trí sân hội có thể khác nhau giữa các địa phương.',
      },
      {
        step: '02',
        title: 'Quân bài và thẻ chơi',
        desc: 'Người chơi giữ bài để đối chiếu với quân được người Hiệu hô. Trong game, bạn có thể mở thẻ đang cầm để xem từng quân.',
      },
      {
        step: '03',
        title: 'Nghệ thuật Hô Thai',
        desc: 'Người hô rút ngẫu nhiên từng thẻ bài trong ống và ứng tác câu thai theo thể thơ lục bát, vè hoặc điệu lý để gợi ý tên quân bài trước khi công bố.',
      },
      {
        step: '04',
        title: 'Diễn Xướng & Nhạc Cụ',
        desc: 'Kết hợp hài hòa giữa giọng hô đối đáp và dàn nhạc dân tộc (đàn nhị, trống, mõ tre, sanh tiền), tạo nên hình thức sinh hoạt văn hóa cộng đồng gần gũi.',
      },
    ],
    rulesBadge: 'Hướng dẫn nhập môn',
    rulesTitle: 'LUẬT CHƠI BÀI CHÒI 4 BƯỚC',
    rulesIntro: 'Bốn bước dưới đây giúp bạn chơi bản nhập môn. Khi dự hội trực tiếp, hãy nghe người Hiệu hướng dẫn theo cách chơi tại chỗ.',
    rulesSteps: [
      {
        step: 'Bước 1',
        title: 'Vào chỗ và nhận bài',
        desc: 'Bắt đầu ván để nhận chỗ và bài tự động. Bình Định dùng thẻ lớn đủ tư liệu, còn Hội An ghép ba quân con có ảnh và bản thu.',
      },
      {
        step: 'Bước 2',
        title: 'Lắng nghe Anh/Chị Hiệu hô thai',
        desc: 'Người điều hành xóc ống thẻ cái, rút từng quân bài và hát câu thai gợi mở. Kết thúc câu hát, tên quân bài được xướng lên rõ ràng.',
      },
      {
        step: 'Bước 3',
        title: 'Đối chiếu và báo trúng',
        desc: 'Sau câu thai, xem quân vừa hô. Nếu quân đó có trên thẻ của bạn, chọn Báo trúng để nhận dấu.',
      },
      {
        step: 'Bước 4',
        title: 'Nhận thưởng khi đủ ba dấu',
        desc: 'Khi đã báo trúng đủ ba quân khác nhau, bạn được nhận thưởng. Các lượt trúng có thể xen kẽ với những lượt hô quân khác.',
      },
    ],
    chantTitle: 'Đặc trưng diễn xướng “Hô Thai”',
    chantDesc:
      '“Hô thai” là phần trọng tâm của hội Bài Chòi: người hô sử dụng các làn điệu xuân nữ, xàng xê, cổ bản kết hợp ca dao, tục ngữ để miêu tả tên quân bài một cách dí dỏm, có vần điệu trước khi xướng đáp án.',
  },
  project: {
    badge: 'Phần 2 · Giới Thiệu Dự Án',
    title: 'DỰ ÁN TRUYỀN THÔNG VĂN HÓA',
    titleHighlight: 'CHÒI OI ĐÚNG BÀI',
    subtitle: 'Giới thiệu tổng quan mục tiêu dự án, tư liệu hình ảnh thực tế của nhóm và bộ sản phẩm merchandise đi kèm.',
    overviewCards: [
      {
        id: 'card-1',
        title: '1. Bối Cảnh & Mục Tiêu Thực Hiện',
        text: 'Trong đời sống hiện đại, việc tiếp cận nghệ thuật Bài Chòi truyền thống ở khán giả trẻ còn hạn chế do ít tư liệu trực quan. Dự án “Chòi Oi Đúng Bài” được xây dựng nhằm hệ thống hóa thông tin cơ bản, luật chơi và cách diễn xướng Bài Chòi thành nội dung rõ ràng, dễ tra cứu trên nền tảng số.',
      },
      {
        id: 'card-2',
        title: '2. Ý Nghĩa Tên Gọi “Chòi Oi Đúng Bài”',
        text: 'Tên gọi kết hợp câu cảm thán quen thuộc trong lời nói hằng ngày ở miền Trung với cụm từ “Đúng bài” — tương ứng với khoảnh khắc người chơi đối chiếu trùng khớp các quân bài trong ván chơi, đồng thời giúp tên dự án ngắn gọn và dễ nhớ.',
      },
      {
        id: 'card-3',
        title: '3. Phạm Vi Triển Khai & Sản Phẩm',
        text: 'Dự án gồm 3 hợp phần chính: bộ nhận diện đồ họa cùng nhân vật minh họa Anh Hiệu – Chị Hiệu; kênh truyền thông Facebook, TikTok kèm bộ vật phẩm lưu niệm; và trang web tích hợp không gian mô phỏng phố cổ Hội An 3D.',
      },
      {
        id: 'card-4',
        title: '4. Nguồn Tư Liệu & Cách Trình Bày',
        text: 'Thông tin về lịch sử và quy tắc chơi được đối chiếu từ các tư liệu về Bài Chòi Trung Bộ, trình bày bằng ngôn ngữ mạch lạc, khách quan để người xem có thể vừa đọc hướng dẫn vừa thực hành trải nghiệm trực tiếp trên trình duyệt.',
      },
    ],
    teamSectionTitle: 'Hình Ảnh Nhóm & Hoạt Động Thực Tế',
    teamSectionSubtitle: 'Tư liệu hình ảnh khảo sát thực địa, sự kiện giới thiệu dự án và hoạt động của nhóm thực hiện (có thể cập nhật bất kỳ lúc nào trong trang Quản trị).',
    merchSectionTitle: 'Bộ Merchandise Của Nhóm',
    merchSectionSubtitle: 'Các ấn phẩm vật lý và quà tặng truyền thông được thiết kế đồng bộ theo bộ nhận diện CHÒI OI ĐÚNG BÀI.',
  },
  teamGallery: INITIAL_TEAM_GALLERY,
  merchandise: INITIAL_MERCHANDISE,
  gameSection: {
    badge: 'Phần 3 · Trải Nghiệm Tương Tác 3D',
    title: 'HỘI BÀI CHÒI',
    titleHighlight: 'HỘI AN VÀ BÌNH ĐỊNH',
    desc: 'Chọn Hội An hoặc Bình Định để khám phá sân hội, nhận bài, nghe câu thai và báo trúng. Mỗi bối cảnh sử dụng bộ ảnh và bản thu riêng.',
  },
  publications: INITIAL_PUBLICATIONS,
  characters: INITIAL_CHARACTERS,
  contactInfo: {
    fanpage: OFFICIAL_LINKS.facebook,
    tiktok: OFFICIAL_LINKS.tiktok,
    email: OFFICIAL_LINKS.email,
    phone: OFFICIAL_LINKS.phone,
    manager: OFFICIAL_LINKS.manager,
    tagline: OFFICIAL_LINKS.tagline,
  },
  updatedAt: '2026-11-15T00:00:00.000Z',
};

// Only genuine user-added or webhook-synced posts are stored
export const INITIAL_SOCIAL_POSTS: SocialPost[] = [];
