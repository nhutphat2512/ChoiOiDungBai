import crypto from 'node:crypto';
// Production targets Node 22, which has no built-in Argon2id. Use portable,
// memory-hard scrypt; retain legacy verification so existing accounts stay valid.
export interface PasswordRecord {algorithm?:'scrypt';salt:string;hash:string;params?:{N:number;r:number;p:number;keyLength:number};username?:string;}
const modern={N:131072,r:8,p:1,keyLength:64};
export function supportedPasswordRecord(value:any):value is PasswordRecord {
 if(!value||typeof value.salt!=='string'||! /^[a-f0-9]{32,64}$/i.test(value.salt)||typeof value.hash!=='string'||! /^[a-f0-9]{128}$/i.test(value.hash))return false;
 if(value.algorithm===undefined)return value.params===undefined;
 return value.algorithm==='scrypt'&&value.params?.N===modern.N&&value.params?.r===8&&value.params?.p===1&&value.params?.keyLength===64;
}
function derive(password:string,salt:string,params=modern):Promise<Buffer>{const input=Buffer.from(password,'utf8');return new Promise((resolve,reject)=>crypto.scrypt(input,salt,params.keyLength,{N:params.N,r:params.r,p:params.p,maxmem:256*1024*1024},(error,key)=>{input.fill(0);error?reject(error):resolve(key);}));}
export async function hashPassword(password:string):Promise<PasswordRecord>{if(typeof password!=='string'||password.length<8||password.length>256)throw new Error('Password length must be 8–256 characters');const salt=crypto.randomBytes(24).toString('hex');const key=await derive(password,salt);try{return {algorithm:'scrypt',salt,hash:key.toString('hex'),params:{...modern}};}finally{key.fill(0);}}
export async function verifyPassword(password:unknown,record:unknown){if(typeof password!=='string'||password.length>256||!supportedPasswordRecord(record))return false;const key=await derive(password,record.salt,record.params||{N:16384,r:8,p:1,keyLength:64});try{return crypto.timingSafeEqual(key,Buffer.from(record.hash,'hex'));}finally{key.fill(0);}}
