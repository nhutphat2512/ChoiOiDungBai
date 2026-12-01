import React,{useEffect,useState} from 'react';
import {analyticsChoice,analyticsConfigured,chooseAnalytics,hasAnalyticsChoice,publicTrackingSuspended,trackExperience} from './analytics.ts';
export function PrivacyChoice(){
 const [open,setOpen]=useState(false),[allowed,setAllowed]=useState(false),[configured,setConfigured]=useState(false),[chosen,setChosen]=useState(true),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
 useEffect(()=>{
  const sync=()=>{setAllowed(analyticsChoice());setChosen(hasAnalyticsChoice());};sync();
  void analyticsConfigured().then(()=>{setConfigured(!publicTrackingSuspended());void trackExperience('page_view');});
  window.addEventListener('storage',sync);window.addEventListener('choioi-analytics-choice',sync);
  const page=()=>void trackExperience('page_view');window.addEventListener('popstate',page);
  const assetError=(event:Event)=>{if(event.target instanceof HTMLImageElement||event.target instanceof HTMLScriptElement||event.target instanceof HTMLMediaElement)void trackExperience('asset_load_error');};
  const loadSample=()=>{const nav=performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming|undefined;if(nav&&nav.duration>0)void trackExperience(nav.duration<3000?'page_load_fast':'page_load_slow',{once:'page-load-sample'});};
  window.addEventListener('error',assetError,true);window.addEventListener('load',loadSample);loadSample();
  return()=>{window.removeEventListener('error',assetError,true);window.removeEventListener('load',loadSample);window.removeEventListener('storage',sync);window.removeEventListener('choioi-analytics-choice',sync);window.removeEventListener('popstate',page);};
 },[]);
 async function choose(value:boolean){setBusy(true);try{await chooseAnalytics(value);setMessage(value?'Đã đồng ý thống kê tùy chọn.':'Đã dừng thống kê và xử lý mã thống kê.');if(value)void trackExperience('page_view');}catch(e){setMessage((e as Error).message);}finally{setAllowed(analyticsChoice());setChosen(hasAnalyticsChoice());setBusy(false);}}
 return <aside className="privacy-choice" aria-label="Quyền riêng tư">
  <div className="privacy-choice-actions"><button onClick={()=>setOpen(!open)} aria-expanded={open}>Quyền riêng tư & thống kê</button>
  {configured&&!chosen&&<><span>Thống kê tùy chọn, không ảnh hưởng trò chơi.</span><button disabled={busy} onClick={()=>void choose(false)}>Từ chối</button><button disabled={busy} onClick={()=>setOpen(true)}>Tìm hiểu & lựa chọn</button></>}</div>
  {open&&<section aria-label="Lựa chọn thống kê">
   <h2>Quyền riêng tư tại Chòi Oi Đúng Bài</h2>
   <p>Đơn vị vận hành: Chòi Oi Đúng Bài. Liên hệ, yêu cầu truy cập, chỉnh sửa, xóa hoặc hạn chế xử lý dữ liệu: <a href="mailto:choioidungbai@gmail.com">choioidungbai@gmail.com</a>.</p>
   <p>Thống kê tùy chọn dùng để cải thiện website: loại thao tác, lỗi tải, nhóm thời gian tải trang, bản đồ, chế độ chơi, mã trình duyệt và phiên ngẫu nhiên. Đây là mã có thể liên kết, không phải dữ liệu hoàn toàn ẩn danh. Chỉ gửi sau khi bạn đồng ý; không gửi tên, tài khoản Admin, đường dẫn phòng, nội dung micro hay ảnh chụp.</p>
   <p>Máy chủ lưu bộ đếm theo ngày cùng mã đã băm để chống trùng, ước tính trình duyệt/phiên, tối đa 90 ngày. Không dùng để quảng cáo. Số trình duyệt không phải số người. Khi rút đồng ý, dừng gửi mới và xóa liên kết mã trong thời hạn lưu; bộ đếm đã tổng hợp được giữ lại.</p>
   <p>IP và thông tin kết nối có thể được Vercel, Supabase và hạ tầng xử lý. Máy chủ dùng mã IP băm để hạn chế lạm dụng, không lưu IP thô trong bản ghi thống kê. Hạ tầng có thể xử lý dữ liệu ngoài Việt Nam; việc bật thống kê phụ thuộc rà soát nơi lưu, hợp đồng và nghĩa vụ chuyển dữ liệu của đơn vị vận hành.</p>
   <details><summary>Dữ liệu cần cho các tính năng khác</summary><p>Chơi không cần đồng ý thống kê. Multiplayer xử lý tên hiển thị, ngoại hình và trạng thái phòng. Voice chỉ phát khi bạn bật micro; LiveKit chuyển âm thanh cho người cùng phòng. Source ứng dụng không ghi âm; hạ tầng vẫn xử lý dữ liệu kết nối. Photobooth tạo ảnh trong trình duyệt và tải về thiết bị. Admin dùng cookie phiên bảo mật. Kết nối Cloud Admin dùng Firebase/Google khi quản trị viên đăng nhập. Nội dung nhúng, liên kết mạng xã hội và font có thể kết nối bên thứ ba.</p><p>Không nhập dữ liệu nhạy cảm vào tên nhân vật hoặc phòng. Nếu bạn chưa đủ tuổi tự đồng ý theo pháp luật, không bật thống kê tùy chọn; hãy nhờ người đại diện hỗ trợ. Bạn có quyền khiếu nại và gửi yêu cầu xử lý dữ liệu qua email trên.</p></details>
   <p role="status">{configured?(allowed?'Hiện tại: Đã đồng ý.':'Hiện tại: Không gửi thống kê.'):'Thống kê tùy chọn hiện chưa được mở.'}</p>
   <div className="privacy-choice-actions"><button disabled={busy||!configured} onClick={()=>void choose(true)}>Đồng ý thống kê</button><button disabled={busy} onClick={()=>void choose(false)}>Từ chối / rút đồng ý</button><button onClick={()=>setOpen(false)}>Đóng</button></div>
  </section>}{message&&<p role="status">{message}</p>}
 </aside>;
}
