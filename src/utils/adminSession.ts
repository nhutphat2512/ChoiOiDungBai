/** A non-secret hint only; never grants Admin rights. HttpOnly cookies and the server remain authoritative. */
export const ADMIN_SESSION_HINT='choi-admin-session-hint';
export function hasAdminSessionHint(storage:Pick<Storage,'getItem'>){return storage.getItem(ADMIN_SESSION_HINT)==='1';}
export function setAdminSessionHint(storage:Pick<Storage,'setItem'|'removeItem'>,active:boolean){if(active)storage.setItem(ADMIN_SESSION_HINT,'1');else storage.removeItem(ADMIN_SESSION_HINT);}
export async function checkAdminSession(fetcher:typeof fetch=fetch){const response=await fetcher('/api/admin/session',{cache:'no-store'});return response.ok;}
