/** Presentation compatibility for legacy CMS text. Never mutates stored originals or asset URLs. */
export function publicText(text:string):string {
 return text.normalize('NFC').replace(/chòi (?:ơi|ôi) đúng bài/gi,m=>m===m.toUpperCase()?'CHÒI OI ĐÚNG BÀI':'Chòi Oi Đúng Bài')
 .replace(/Choi Oi Dung Bai/g,'Chòi Oi Đúng Bài')
 .replace(/đặc trưng diễn xướng/gi,'Đặc trưng nghệ thuật')
 .replace(/người đồng diễn xướng/gi,'Người cùng biểu diễn')
 .replace(/không gian diễn xướng/gi,'không gian biểu diễn')
 .replace(/diễn xướng/gi,'biểu diễn');
}
export function publicContent<T>(value:T,key=''):T {
 // Preserve source attribution, quotations, identifiers, URLs and filenames verbatim.
 if(/^(id|key|source|citation|quote|url|href|src|image|file|audio|email|link|slug|path|storedName)$/i.test(key))return value;
 if(key==='titleLine1'&&typeof value==='string'&&/^chòi [ơô]i$/i.test(value.normalize('NFC')))return (value===value.toUpperCase()?'CHÒI OI':'Chòi Oi') as T;
 if(typeof value==='string')return (/^(https?:|mailto:|\/)/.test(value)?value:publicText(value)) as T;
 if(Array.isArray(value))return value.map(v=>publicContent(v)) as T;
 if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,publicContent(v,k)])) as T;
 return value;
}
