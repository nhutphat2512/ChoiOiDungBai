export async function requestWebsiteUpdates(method='GET',body?:unknown,id=''){
 const operation=method==='GET'?'tải danh sách':method==='DELETE'?'xóa bản cập nhật':'lưu bản cập nhật';
 let r:Response;try{r=await fetch('/api/admin/updates'+(id?'/'+encodeURIComponent(id):''),{method,credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});}catch{throw Error('Không kết nối được máy chủ để '+operation+'. Hãy thử lại.');}
 const d=await r.json().catch(()=>null);
 if(!r.ok){const message=r.status===401?'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.':r.status===403?(d?.message?.includes('Nguồn yêu cầu')?d.message:'Tài khoản không có quyền quản lý cập nhật.'):r.status>=500?'Không thể '+operation+'. Kho dữ liệu/API chưa xác nhận thao tác; hãy thử lại.':d?.message||'Không thể '+operation+'. Hãy thử lại.';throw Object.assign(Error(message),{status:r.status});}
 if(!d||(method==='GET'&&!Array.isArray(d.items))||(method==='PUT'&&!d.item?.id)||(method==='DELETE'&&d.success!==true))throw Error('Phản hồi dữ liệu không hợp lệ; chưa xác nhận '+operation+'.');
 return d;
}
export function updatesListStatus(state:'loading'|'loaded'|'error',count:number){return state==='loading'?'Đang tải bản cập nhật…':state==='error'?'Chưa tải được danh sách bản cập nhật.':count===0?'Chưa có bản cập nhật.':'';}
