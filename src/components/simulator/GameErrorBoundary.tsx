import React from 'react';
/** Keep website content usable if a lazy game chunk or WebGL setup fails. */
export class GameErrorBoundary extends React.Component<{children:React.ReactNode;lang:'vi'|'en'},{failed:boolean}>{
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true};}
 render(){if(!this.state.failed)return this.props.children;const en=this.props.lang==='en';return <div role="alert" className="p-6 text-center rounded-2xl border border-white/30"><p>{en?'The 3D game could not load. Your browser may have run out of graphics memory or the connection was interrupted.':'Không tải được game 3D. Trình duyệt có thể thiếu bộ nhớ đồ họa hoặc kết nối bị gián đoạn.'}</p><button className="mt-4 px-4 py-3 rounded-xl bg-emerald-700 text-white" onClick={()=>window.location.reload()}>{en?'Reload page':'Tải lại trang'}</button></div>;}
}
