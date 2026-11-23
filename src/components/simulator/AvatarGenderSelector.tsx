import React from 'react';
export function AvatarGenderSelector({value,onChange}:{value:'male'|'female';onChange:(value:'male'|'female')=>void}){
 return <div className="flex gap-3" role="group" aria-label="Nhân vật">Nhân vật:{(['male','female'] as const).map(g=><button type="button" key={g} className={`px-4 py-2 border rounded-lg transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5D76E] focus-visible:ring-offset-2 focus-visible:ring-offset-[#10251e] ${value===g?'bg-[#F5D76E] text-[#12382B] border-[#FFD65A] shadow-[0_0_0_1px_#FFD65A] font-bold':'bg-transparent text-white border-white hover:border-[#F5D76E]'}`} aria-pressed={value===g} onClick={()=>onChange(g)}>{g==='male'?'Nam':'Nữ'}</button>)}</div>;
}
