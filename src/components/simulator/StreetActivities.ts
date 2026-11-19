export interface Delivery {id:string;name:string;position:[number,number,number];}
export interface StreetProgress {water:number;drinks:number;lanterns:number;lanternColors:string[];craftStep:number;color:string;delivery:Delivery|null;delivered:number;notice:string;}
export const initialStreetProgress:StreetProgress={water:0,drinks:0,lanterns:0,lanternColors:[],craftStep:0,color:'#ed9f32',delivery:null,delivered:0,notice:''};
export type StreetAction={type:'water'|'drink'|'craft'|'release'|'cancel'}|{type:'color';color:string}|{type:'take';target:Delivery}|{type:'deliver';shopId:string};
export function streetActivity(s:StreetProgress,a:StreetAction):StreetProgress {
 switch(a.type){
  case 'water':return s.water>=3?{...s,notice:'Bạn đã mang đủ 3 ly nước.'}:{...s,water:s.water+1,notice:'Đã nhận một ly nước vào túi đồ.'};
  case 'drink':return s.water?{...s,water:s.water-1,drinks:s.drinks+1,notice:'Bạn đã uống nước và nghỉ chân.'}:{...s,notice:'Bạn chưa có nước trong túi.'};
  case 'color':return {...s,color:a.color};
  case 'craft':return s.craftStep===2?{...s,craftStep:0,lanterns:s.lanterns+1,lanternColors:[...s.lanternColors,s.color],notice:'Đèn giấy đã hoàn thành và được thêm vào túi.'}:{...s,craftStep:s.craftStep+1,notice:s.craftStep===0?'Đã chọn giấy màu. Tiếp theo gấp cánh đèn.':'Đã gấp cánh. Lắp đế để hoàn thành.'};
  case 'release':return s.lanterns?{...s,lanterns:s.lanterns-1,lanternColors:s.lanternColors.slice(1),notice:'Đèn bạn làm đã được thả xuống sông.'}:s;
  case 'take':return s.delivery?s:{...s,delivery:a.target,notice:`Đã nhận gói hàng. Mang tới ${a.target.name}, theo dấu màu xanh.`};
  case 'deliver':return s.delivery?.id===a.shopId?{...s,delivery:null,delivered:s.delivered+1,notice:'Đã trao gói hàng cho chủ quán. Hoàn thành một chuyến giao!'}:{...s,notice:'Đây chưa phải quán nhận hàng.'};
  case 'cancel':return {...s,delivery:null,notice:'Đã trả đơn giao hàng.'};
 }
}
