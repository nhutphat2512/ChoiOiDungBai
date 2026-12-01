import React,{useEffect,useState} from 'react';
import {analyticsChoice,analyticsConfigured,chooseAnalytics,publicTrackingSuspended,trackExperience,trackOptionalExperience,flushAggregate} from './analytics.ts';
/** Aggregate counters plus consent-gated optional measurement; no public controls or overlays. */
export function ExperienceTracking(){
 useEffect(()=>{
  void analyticsConfigured().then(()=>{void trackExperience('page_view');});
  const page=()=>void trackExperience('page_view');window.addEventListener('popstate',page);
  const assetError=(event:Event)=>{if(event.target instanceof HTMLImageElement||event.target instanceof HTMLScriptElement||event.target instanceof HTMLMediaElement)void trackExperience('asset_load_error');};
  const loadSample=()=>{const nav=performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming|undefined;if(nav&&nav.duration>0)void trackExperience(nav.duration<3000?'page_load_fast':'page_load_slow',{once:'page-load-sample'});};
  const flush=()=>{if(document.visibilityState==='hidden')void flushAggregate();};window.addEventListener('pagehide',flushAggregate);document.addEventListener('visibilitychange',flush);
  window.addEventListener('error',assetError,true);window.addEventListener('load',loadSample);loadSample();
  return()=>{window.removeEventListener('pagehide',flushAggregate);document.removeEventListener('visibilitychange',flush);window.removeEventListener('error',assetError,true);window.removeEventListener('load',loadSample);window.removeEventListener('popstate',page);};
 },[]);
 return null;
}
export function PrivacyChoice(){
 useEffect(()=>{const previous=document.title;document.title="Chính sách quyền riêng tư | Chòi Oi Đúng Bài";return()=>{document.title=previous;};},[]);
 const [allowed,setAllowed]=useState(false),[configured,setConfigured]=useState(false),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
 useEffect(()=>{const sync=()=>setAllowed(analyticsChoice());sync();void analyticsConfigured().then(()=>setConfigured(!publicTrackingSuspended()));window.addEventListener('storage',sync);window.addEventListener('choioi-analytics-choice',sync);return()=>{window.removeEventListener('storage',sync);window.removeEventListener('choioi-analytics-choice',sync);};},[]);
 async function choose(value:boolean){setBusy(true);try{await chooseAnalytics(value);setMessage(value?(configured?'Đã lưu lựa chọn Đồng ý.':'Đã lưu lựa chọn Đồng ý. Thống kê tùy chọn có phân biệt trình duyệt chưa được mở.'):'Đã lưu lựa chọn Từ chối và dừng thống kê tùy chọn.');if(value&&configured)void trackOptionalExperience('page_view');}catch(e){setMessage((e as Error).message);}finally{setAllowed(analyticsChoice());setBusy(false);}}
 return <main className="privacy-page"><a className="privacy-back" href="/">← Về trang chủ</a><article aria-labelledby="privacy-title">
  <header className="privacy-header"><p className="privacy-eyebrow">CHÒI OI ĐÚNG BÀI</p><h1 id="privacy-title">Chính sách quyền riêng tư</h1><p className="privacy-date">Cập nhật ngày <time dateTime="2026-12-01">01 tháng 12 năm 2026</time></p></header>
  <div className="privacy-intro">
   <p>Chòi Oi Đúng Bài là website được xây dựng trong khuôn khổ đồ án truyền thông, nhằm giới thiệu những giá trị văn hóa của nghệ thuật Bài Chòi thông qua nội dung tìm hiểu và các hoạt động trải nghiệm tương tác.</p>
   <p>Dự án phục vụ mục đích học tập, nghiên cứu và truyền thông văn hóa, không hướng đến việc kinh doanh hoặc khai thác dữ liệu cá nhân vì mục đích thương mại.</p>
   <p>Chúng tôi tôn trọng quyền riêng tư của người truy cập và thực hiện việc xử lý thông tin theo nguyên tắc minh bạch, có mục đích rõ ràng và phù hợp với quy định pháp luật Việt Nam.</p>
  </div>
  <section aria-labelledby="privacy-information"><h2 id="privacy-information">1. Thông tin được xử lý</h2>
   <p>Tùy hoạt động bạn lựa chọn, website có thể xử lý những thông tin sau:</p>
   <ul><li><strong>Nhân vật:</strong> tên hiển thị và ngoại hình do bạn lựa chọn. Các lựa chọn này được ghi nhớ trên trình duyệt để thuận tiện khi quay lại.</li><li><strong>Phòng chơi cùng bạn bè:</strong> tên phòng, thông tin nhân vật, vị trí, chuyển động, trạng thái tham gia và kết quả ván chơi cần thiết để những người trong phòng cùng trải nghiệm.</li><li><strong>Giao tiếp bằng giọng nói:</strong> âm thanh từ micro khi bạn chủ động bật chức năng này, cùng thông tin kết nối cần thiết để truyền âm thanh.</li><li><strong>Hoạt động website:</strong> thông tin kết nối, trình duyệt và lỗi truy cập cần cho việc vận hành, bảo vệ website. Nếu bạn đồng ý thống kê tùy chọn, website còn ghi nhận lượt truy cập, loại hoạt động, bản đồ, chế độ trải nghiệm và thông tin phân biệt lượt truy cập trên cùng trình duyệt.</li><li><strong>Liên hệ:</strong> địa chỉ email và nội dung bạn tự gửi khi góp ý hoặc yêu cầu hỗ trợ.</li></ul>
   <p>Bạn nên sử dụng biệt danh, tránh đưa họ tên đầy đủ, số điện thoại, địa chỉ hoặc thông tin riêng tư vào tên nhân vật, tên phòng và nội dung trao đổi.</p>
  </section>
  <section aria-labelledby="privacy-purposes"><h2 id="privacy-purposes">2. Mục đích sử dụng</h2>
   <p>Thông tin cần thiết được sử dụng để hiển thị nhân vật, kết nối người tham gia, duy trì phòng chơi, hỗ trợ giao tiếp, xử lý yêu cầu và phòng ngừa hành vi gây ảnh hưởng đến an toàn của website.</p>
   <p>Thống kê tùy chọn hỗ trợ đánh giá mức độ quan tâm đến nội dung văn hóa và cải thiện chất lượng trải nghiệm khi có cơ sở hợp pháp. Dự án không bán dữ liệu cá nhân hoặc sử dụng dữ liệu cho quảng cáo thương mại.</p>
  </section>
  <section aria-labelledby="privacy-experience"><h2 id="privacy-experience">3. Quyền riêng tư trong trải nghiệm</h2>
   <p><strong>Chơi cá nhân:</strong> bạn không cần đăng ký tài khoản để khám phá. Nhân vật và các lựa chọn trải nghiệm được sử dụng trên thiết bị; việc chơi không đồng nghĩa với đồng ý thống kê.</p>
   <p><strong>Chơi cùng bạn bè:</strong> tên, ngoại hình và trạng thái nhân vật được chia sẻ với người cùng phòng. Chỉ chia sẻ đường dẫn phòng với người bạn muốn mời; đường dẫn có thể được người nhận chuyển tiếp.</p>
   <p><strong>Trò chuyện bằng giọng nói (voice chat):</strong> micro mặc định tắt. Bạn có thể bật hoặc tắt micro, ngừng nghe người khác và rời kết nối giọng nói độc lập với việc chơi. Website không có chức năng ghi âm hay lưu nội dung cuộc trò chuyện; người cùng phòng vẫn có thể nghe và tự ghi lại bằng thiết bị của họ.</p>
   <p><strong>Góc ảnh kỷ niệm (photobooth):</strong> ảnh nhân vật và khung ảnh được tạo ngay trên thiết bị để bạn tải về. Chức năng này không sử dụng camera để chụp khuôn mặt thật và không tự gửi ảnh đã tạo về nơi lưu trữ của dự án. Bạn quyết định việc lưu hoặc chia sẻ ảnh.</p>
  </section>
  <section aria-labelledby="privacy-statistics"><h2 id="privacy-statistics">4. Thống kê và quyền lựa chọn</h2>
   <p>Thông tin cần cho kết nối, bảo vệ website và duy trì tính năng được phân biệt với thống kê tùy chọn. Cookie và phần ghi nhớ trên trình duyệt có thể được dùng để giữ phiên tham gia, lựa chọn nhân vật hoặc trạng thái đăng nhập của người quản trị.</p>
   <p>Website tự động cộng số lượt truy cập và hoạt động theo ngày để đánh giá nội dung. Bộ đếm này không lưu tên, địa chỉ mạng, thông tin phòng, mã trình duyệt hay lịch sử của từng người; số lượt không phải số người khác nhau. Tín hiệu yêu cầu không theo dõi của trình duyệt được tôn trọng. Thông tin kết nối cần thiết vẫn có thể được bên vận hành đường truyền xử lý như nêu tại mục 6.</p>
   <p>Thống kê tùy chọn có thông tin phân biệt trình duyệt chỉ được gửi khi chức năng này được mở và bạn chủ động đồng ý. Việc tiếp tục truy cập, im lặng hoặc không chọn một nút không được coi là đồng ý. Từ chối không làm mất quyền tìm hiểu nội dung hoặc chơi.</p>
   <p>Khi được sử dụng, thống kê tùy chọn có thông tin phân biệt trình duyệt và phiên truy cập, nên không được coi là hoàn toàn ẩn danh. Số trình duyệt ước tính không tương đương với số người thực tế. Tên nhân vật, nội dung giọng nói và ảnh photobooth không nằm trong thông tin thống kê được gửi.</p>
   <p>Đối với thống kê tùy chọn có thông tin phân biệt trình duyệt, bạn có thể đồng ý, từ chối hoặc rút lại tại đây trên trình duyệt đang sử dụng. Khi rút lại, việc gửi mới dừng lại; website gửi yêu cầu loại bỏ liên kết thống kê với trình duyệt của bạn. Nếu chưa thực hiện được do mất kết nối, bạn sẽ được thông báo để thử lại. Các số đếm đã tổng hợp có thể được giữ lại.</p>
   <details className="privacy-preferences"><summary>Lựa chọn thống kê tùy chọn</summary><p role="status">{allowed?'Lựa chọn hiện tại: Đồng ý.':'Lựa chọn hiện tại: Từ chối.'}{!configured&&' Thống kê tùy chọn có phân biệt trình duyệt chưa được mở.'}</p><div className="privacy-choice-actions"><button disabled={busy} onClick={()=>void choose(true)}>Đồng ý</button><button disabled={busy} onClick={()=>void choose(false)}>Từ chối</button></div>{message&&<p role="status">{message}</p>}</details>
  </section>
  <section aria-labelledby="privacy-retention"><h2 id="privacy-retention">5. Bảo vệ và lưu giữ thông tin</h2>
   <p>Dự án giới hạn việc tiếp cận thông tin theo nhiệm vụ quản trị và sử dụng các biện pháp bảo vệ phù hợp với hoạt động của website. Không có phương thức truyền hoặc lưu trữ nào bảo đảm an toàn tuyệt đối; vui lòng báo cho chúng tôi nếu phát hiện dấu hiệu sử dụng thông tin trái phép.</p>
   <ul><li><strong>Lựa chọn trên thiết bị:</strong> thông tin nhân vật và lựa chọn thống kê có thể được giữ đến khi bạn thay đổi hoặc xóa dữ liệu của website trong trình duyệt. Nên rút đồng ý trước khi xóa nếu bạn muốn xử lý cả thông tin thống kê đã gửi.</li><li><strong>Phòng chơi và phiên tham gia:</strong> được sử dụng trong thời gian còn hiệu lực để duy trì trải nghiệm và hỗ trợ kết nối lại. Hết hiệu lực không có nghĩa là mọi bản lưu được xóa ngay; thời điểm xóa còn phụ thuộc việc dọn dữ liệu và các yêu cầu an toàn, pháp lý áp dụng.</li><li><strong>Thống kê tùy chọn:</strong> cơ chế hiện tại giới hạn khoảng dữ liệu sử dụng cho báo cáo trong 90 ngày gần nhất. Việc xóa các bản lưu hết hạn cần được thực hiện trong quá trình vận hành; đây không phải cam kết rằng mọi bản sao đều tự xóa sau đúng 90 ngày.</li><li><strong>Giọng nói và ảnh:</strong> chức năng trò chuyện của website không tạo bản ghi âm. Ảnh tải về nằm trên thiết bị của bạn và do bạn quản lý.</li><li><strong>Yêu cầu hỗ trợ và thông tin vận hành:</strong> thời gian giữ được xác định theo mục đích xử lý yêu cầu, bảo đảm an toàn, giải quyết khiếu nại và nghĩa vụ pháp luật. Thời hạn cụ thể đối với thư liên hệ, nhật ký và bản sao lưu cần được xác nhận theo thực tế vận hành.</li></ul>
  </section>
  <section aria-labelledby="privacy-sharing"><h2 id="privacy-sharing">6. Chia sẻ và xử lý thông tin</h2>
   <p>Thông tin có thể được tiếp cận bởi người phụ trách dự án trong phạm vi công việc; đơn vị hỗ trợ vận hành, truyền tải nội dung hoặc kết nối giọng nói trong phạm vi cung cấp chức năng; người cùng phòng đối với thông tin bạn chia sẻ trong trải nghiệm; và cơ quan có thẩm quyền khi có căn cứ pháp luật.</p>
   <p>Việc tải phông chữ, hình ảnh, nội dung nhúng hoặc mở liên kết ngoài có thể tạo kết nối với bên cung cấp nội dung. Bên đó có thể nhận thông tin kết nối và áp dụng chính sách riêng. Bạn nên xem chính sách của trang được mở trước khi cung cấp thêm thông tin.</p>
   <p>Một phần hoạt động truyền tải hoặc lưu giữ có thể diễn ra ngoài Việt Nam. Thông tin cụ thể về danh tính bên tiếp nhận, quốc gia xử lý và thời hạn lưu của từng bên hiện chưa được xác nhận đầy đủ. Dự án cần hoàn thiện và công khai các thông tin bắt buộc tương ứng; bạn có thể yêu cầu làm rõ qua địa chỉ liên hệ tại mục 10. Chính sách này không thay thế các nghĩa vụ về chuyển dữ liệu ra nước ngoài.</p>
  </section>
  <section aria-labelledby="privacy-rights"><h2 id="privacy-rights">7. Quyền của người truy cập</h2>
   <p>Theo pháp luật áp dụng, bạn có quyền được biết về việc xử lý thông tin của mình; đồng ý hoặc không đồng ý; truy cập, chỉnh sửa, yêu cầu xóa; rút lại đồng ý, yêu cầu hạn chế xử lý, phản đối; khiếu nại, tố cáo, khởi kiện và yêu cầu bồi thường khi có căn cứ.</p>
   <p>Vui lòng gửi yêu cầu đến email tại mục 10 và mô tả thông tin hoặc hoạt động liên quan. Chúng tôi có thể cần xác minh phù hợp để tránh cung cấp hoặc xóa nhầm thông tin của người khác. Việc giải quyết thực hiện trong phạm vi và thời hạn pháp luật quy định; nếu không thể đáp ứng một phần yêu cầu, lý do và hướng xử lý cần được thông báo cho bạn.</p>
  </section>
  <section aria-labelledby="privacy-children"><h2 id="privacy-children">8. Bảo vệ trẻ em</h2>
   <p>Trẻ em cần sự hướng dẫn của cha, mẹ hoặc người đại diện hợp pháp khi tham gia hoạt động trực tuyến. Không nên chia sẻ tên thật, trường học, địa chỉ, thông tin liên lạc hoặc bật giao tiếp bằng giọng nói với người không quen biết.</p>
   <p>Người đại diện hợp pháp thực hiện các quyền liên quan đến dữ liệu của trẻ em theo quy định. Khi xử lý để công bố hoặc tiết lộ thông tin riêng tư của trẻ em từ đủ 7 tuổi, cần có sự đồng ý của cả trẻ em và người đại diện hợp pháp, trừ trường hợp pháp luật quy định khác.</p>
   <p>Không bật thống kê tùy chọn hoặc chia sẻ thông tin riêng tư của trẻ em khi chưa có sự hỗ trợ và đồng ý phù hợp. Nếu phát hiện thông tin trẻ em được chia sẻ không phù hợp, hãy liên hệ để yêu cầu xem xét, ngừng xử lý hoặc xóa theo quy định.</p>
  </section>
  <section aria-labelledby="privacy-changes"><h2 id="privacy-changes">9. Cập nhật chính sách</h2>
   <p>Phiên bản mới được đăng tại trang này cùng ngày cập nhật. Những thay đổi quan trọng về loại thông tin, mục đích xử lý hoặc quyền lựa chọn sẽ được thông tin rõ tại đây và trong mục Lịch sử cập nhật của website khi được công bố. Nếu cần sự đồng ý mới, sự đồng ý trước đó không tự động thay thế cho lựa chọn mới của bạn.</p>
  </section>
  <section aria-labelledby="privacy-contact"><h2 id="privacy-contact">10. Thông tin liên hệ</h2>
   <p><strong>Dự án Chòi Oi Đúng Bài</strong><br/>Email tiếp nhận góp ý và yêu cầu về dữ liệu cá nhân: <a href="mailto:choioidungbai@gmail.com">choioidungbai@gmail.com</a>.</p>
   <p>Khi liên hệ, chỉ cung cấp thông tin cần thiết để giải quyết yêu cầu; không gửi mật khẩu hoặc thông tin riêng tư của người khác.</p>
  </section>
 </article></main>;
}
