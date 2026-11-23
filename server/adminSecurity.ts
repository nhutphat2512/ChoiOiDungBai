import crypto from 'node:crypto';import type {Request,Response} from 'express';
export const SESSION_MS=8*3600000;
export const digestToken=(token:string)=>crypto.createHash('sha256').update(token).digest('hex'); // Opaque random tokens, never passwords.
export const cookieToken=(q:Request)=>{const t=q.headers.cookie?.match(/(?:^|;\s*)choioi_session=([a-f0-9]{64})(?:;|$)/)?.[1];return t;};
export function validRequestOrigin(q:Request){if(q.headers['sec-fetch-site']==='cross-site')return false;if(!q.headers.origin)return true;try{const origin=new URL(q.headers.origin);const secure=process.env.VERCEL==='1'||process.env.NODE_ENV==='production';return origin.host===q.headers.host&&origin.protocol===(secure?'https:':q.protocol+':');}catch{return false;}}
export const issueSessionCookie=(r:Response,token:string,secure=true)=>r.cookie('choioi_session',token,{httpOnly:true,secure,sameSite:'strict',maxAge:SESSION_MS,path:'/'});
export const clearSessionCookie=(r:Response,secure=true)=>r.clearCookie('choioi_session',{httpOnly:true,secure,sameSite:'strict',path:'/'});
export function clientAddress(q:Request){if(process.env.VERCEL==='1'){const v=q.headers['x-vercel-forwarded-for']||q.headers['x-forwarded-for'];if(typeof v==='string')return v.split(',')[0].trim();}return q.socket.remoteAddress||'unknown';}
export function normalizedUsername(value:unknown){return typeof value==='string'?value.trim().toLowerCase():'';}
