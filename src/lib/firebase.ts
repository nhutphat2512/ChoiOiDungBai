import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { SiteContent, SocialPost } from '../types/index.ts';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Connection probe on boot (test/connection requires admin auth, so unauthenticated permission-denied is normal)
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export function onFirebaseAuthChange(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGoogleAdmin(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function signOutFirebase(): Promise<void> {
  await signOut(auth);
}

export function sanitizeFirestoreId(raw: string): string {
  const cleaned = String(raw || 'doc').replace(/[^a-zA-Z0-9_\-]/g, '_');
  return (cleaned || 'doc').slice(0, 128);
}

function stripUndefinedDeep<T>(val: T): T {
  if (Array.isArray(val)) {
    return val.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (val && typeof val === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return val;
}

export function canWriteToFirestore(): boolean {
  const user = auth.currentUser;
  return Boolean(user && user.emailVerified);
}

export async function saveSectionToFirestore(
  sectionId: string,
  title: string,
  fields: Record<string, unknown>,
  items: Array<Record<string, unknown>>
): Promise<void> {
  if (!canWriteToFirestore() || !auth.currentUser) return;
  const safeId = sanitizeFirestoreId(sectionId).slice(0, 64);
  const path = `site_content/${safeId}`;
  const docRef = doc(db, 'site_content', safeId);

  const cleanFields = stripUndefinedDeep(fields || {});
  const cleanItems = (items || [])
    .slice(0, 100)
    .map((item) => stripUndefinedDeep(item));
  const safeTitle = (title || safeId).slice(0, 500);
  const uid = auth.currentUser.uid;

  try {
    const existing = await getDoc(docRef);
    if (existing.exists()) {
      await updateDoc(docRef, {
        title: safeTitle,
        fields: cleanFields,
        items: cleanItems,
        isPublic: true,
        updatedBy: uid,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        sectionId: safeId,
        title: safeTitle,
        fields: cleanFields,
        items: cleanItems,
        isPublic: true,
        updatedBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function savePostToFirestore(post: SocialPost): Promise<void> {
  if (!canWriteToFirestore() || !auth.currentUser) return;
  const safeId = sanitizeFirestoreId(post.id);
  const path = `social_posts/${safeId}`;
  const docRef = doc(db, 'social_posts', safeId);
  const uid = auth.currentUser.uid;

  const validPlatform = post.platform === 'tiktok' ? 'tiktok' : 'facebook';
  const allowedMediaTypes = ['image', 'video', 'album', 'status', 'reel'] as const;
  const mediaType = allowedMediaTypes.includes(post.mediaType as any)
    ? (post.mediaType as (typeof allowedMediaTypes)[number])
    : validPlatform === 'tiktok'
    ? 'video'
    : 'image';

  const rawThumb = post.thumbnailUrl || '/Logo.png';
  // Firestore rules restrict thumbnail_url <= 2000 chars and don't allow base64 payloads
  const safeThumb = rawThumb.startsWith('data:')
    ? '/Logo.png'
    : rawThumb.slice(0, 2000);

  const payloadFields = {
    platform: validPlatform,
    external_post_id: (post.external_post_id || safeId).slice(0, 256),
    permalink: (post.url || 'https://www.facebook.com/ChoiOiDungBai/').slice(0, 1000),
    content_text: (post.description || post.title || 'Bài viết mới').slice(0, 5000),
    media_type: mediaType,
    thumbnail_url: safeThumb,
    author: (post.author || (validPlatform === 'facebook' ? 'Chòi Oi Đúng Bài Fanpage' : '@choioidungbai_')).slice(0, 200),
    published_at: (post.publishedAt || new Date().toISOString()).slice(0, 64),
    is_featured: Boolean(post.isFeatured),
    isPublic: true,
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  };

  try {
    const existing = await getDoc(docRef);
    if (existing.exists()) {
      await updateDoc(docRef, payloadFields);
    } else {
      await setDoc(docRef, {
        id: safeId,
        ...payloadFields,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deletePostFromFirestore(postId: string): Promise<void> {
  if (!canWriteToFirestore()) return;
  const safeId = sanitizeFirestoreId(postId);
  const path = `social_posts/${safeId}`;
  try {
    await deleteDoc(doc(db, 'social_posts', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncFullSiteContentToFirestore(content: SiteContent): Promise<void> {
  if (!canWriteToFirestore()) return;
  await Promise.all([
    saveSectionToFirestore('hero', 'Hero Showcase', content.hero as unknown as Record<string, unknown>, []),
    saveSectionToFirestore(
      'heritage',
      'Nghệ Thuật Bài Chòi',
      {
        badge: content.heritage.badge,
        title: content.heritage.title,
        subtitle: content.heritage.subtitle,
        unescoYear: content.heritage.unescoYear,
        unescoTitle: content.heritage.unescoTitle,
        unescoSummary: content.heritage.unescoSummary,
        rulesBadge: content.heritage.rulesBadge,
        rulesTitle: content.heritage.rulesTitle,
        rulesIntro: content.heritage.rulesIntro,
        chantTitle: content.heritage.chantTitle,
        chantDesc: content.heritage.chantDesc,
        pillars: content.heritage.pillars,
        rulesSteps: content.heritage.rulesSteps,
      },
      []
    ),
    saveSectionToFirestore(
      'project',
      'Về Dự Án',
      {
        badge: content.project.badge,
        title: content.project.title,
        titleHighlight: content.project.titleHighlight,
        subtitle: content.project.subtitle,
        teamSectionTitle: content.project.teamSectionTitle,
        teamSectionSubtitle: content.project.teamSectionSubtitle,
        merchSectionTitle: content.project.merchSectionTitle,
        merchSectionSubtitle: content.project.merchSectionSubtitle,
      },
      content.project.overviewCards as unknown as Array<Record<string, unknown>>
    ),
    saveSectionToFirestore(
      'teamGallery',
      'Hình Ảnh Nhóm & Sự Kiện',
      {},
      content.teamGallery as unknown as Array<Record<string, unknown>>
    ),
    saveSectionToFirestore(
      'merchandise',
      'Bộ Merchandise',
      {},
      content.merchandise as unknown as Array<Record<string, unknown>>
    ),
    saveSectionToFirestore(
      'gameSection',
      'Game 3D Hội An',
      content.gameSection as unknown as Record<string, unknown>,
      []
    ),
    saveSectionToFirestore(
      'publications',
      'Ấn Phẩm Thiết Kế',
      {},
      content.publications as unknown as Array<Record<string, unknown>>
    ),
    saveSectionToFirestore(
      'characters',
      'Nhân Vật Bài Chòi',
      {},
      content.characters as unknown as Array<Record<string, unknown>>
    ),
    saveSectionToFirestore(
      'contactInfo',
      'Thông Tin Liên Hệ',
      content.contactInfo as unknown as Record<string, unknown>,
      []
    ),
  ]);
}

export async function fetchPublicFirestoreData(): Promise<{
  siteContentPatch: Partial<SiteContent>;
  posts: SocialPost[];
}> {
  const siteContentPatch: Partial<SiteContent> = {};
  const posts: SocialPost[] = [];

  try {
    const sectionsSnap = await getDocs(
      query(collection(db, 'site_content'), where('isPublic', '==', true))
    );
    sectionsSnap.forEach((docSnap) => {
      const data = docSnap.data();
      const id = data.sectionId || docSnap.id;
      const fields = (data.fields || {}) as Record<string, any>;
      const items = Array.isArray(data.items) ? data.items : [];
      if (id === 'hero' && Object.keys(fields).length > 0) {
        siteContentPatch.hero = fields as SiteContent['hero'];
      } else if (id === 'heritage' && Object.keys(fields).length > 0) {
        siteContentPatch.heritage = fields as SiteContent['heritage'];
      } else if (id === 'project' && Object.keys(fields).length > 0) {
        siteContentPatch.project = {
          ...(fields as Omit<SiteContent['project'], 'overviewCards'>),
          overviewCards: items as SiteContent['project']['overviewCards'],
        };
      } else if (id === 'teamGallery' && items.length > 0) {
        siteContentPatch.teamGallery = items as SiteContent['teamGallery'];
      } else if (id === 'merchandise' && items.length > 0) {
        siteContentPatch.merchandise = items as SiteContent['merchandise'];
      } else if (id === 'gameSection' && Object.keys(fields).length > 0) {
        siteContentPatch.gameSection = fields as SiteContent['gameSection'];
      } else if (id === 'publications' && items.length > 0) {
        siteContentPatch.publications = items as SiteContent['publications'];
      } else if (id === 'characters' && items.length > 0) {
        siteContentPatch.characters = items as SiteContent['characters'];
      } else if (id === 'contactInfo' && Object.keys(fields).length > 0) {
        siteContentPatch.contactInfo = fields as SiteContent['contactInfo'];
      }
    });
  } catch (err) {
    console.warn('[Firebase] Public site_content fetch skipped:', err);
  }

  try {
    const postsSnap = await getDocs(
      query(collection(db, 'social_posts'), where('isPublic', '==', true))
    );
    postsSnap.forEach((docSnap) => {
      const r = docSnap.data();
      posts.push({
        id: r.id || docSnap.id,
        platform: r.platform === 'tiktok' ? 'tiktok' : 'facebook',
        external_post_id: r.external_post_id,
        title: r.content_text?.substring(0, 90) || 'Bài viết mới',
        url: r.permalink,
        publishedAt: r.published_at || new Date().toISOString(),
        thumbnailUrl: r.thumbnail_url || '/Logo.png',
        description: r.content_text || '',
        author: r.author || 'Chòi Oi Đúng Bài',
        mediaType: r.media_type || 'image',
        isFeatured: Boolean(r.is_featured),
        syncSource: 'realtime',
      });
    });
    posts.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
  } catch (err) {
    console.warn('[Firebase] Public social_posts fetch skipped:', err);
  }

  return { siteContentPatch, posts };
}
