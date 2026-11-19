export type PlatformType = 'facebook' | 'tiktok';

export type MediaType = 'image' | 'video' | 'album' | 'status' | 'reel';

export interface SocialPost {
  id: string;
  platform: PlatformType;
  external_post_id?: string;
  title: string;
  url: string;
  publishedAt: string;
  thumbnailUrl: string;
  description: string;
  author: string;
  mediaType?: MediaType;
  subAttachments?: string[];
  embedHtml?: string;
  frameRatio?: '9:16' | '1:1' | '16:9';
  hashtags?: string[];
  isFeatured: boolean;
  likesCount?: number;
  commentsCount?: number;
  sharesCount?: number;
  syncSource?: 'webhook' | 'scheduler' | 'manual' | 'realtime' | 'api';
}

export type PublicationCategory =
  | 'all'
  | 'identity'
  | 'keyvisual'
  | 'character'
  | 'cover'
  | 'elements'
  | 'social';

export interface Publication {
  id: string;
  title: string;
  category: 'identity' | 'keyvisual' | 'character' | 'cover' | 'elements' | 'social';
  categoryLabel: string;
  image: string;
  description: string;
  dimensions?: string;
  material?: string;
  year: string;
  isFeatured: boolean;
  tags: string[];
  socialLink?: string;
  socialPlatform?: PlatformType;
}

export interface CharacterItem {
  id: string;
  name: string;
  title: string;
  role: string;
  image: string;
  sketchImage?: string;
  personality: string;
  story: string;
  storyEn?: string;
  signatureSong: string;
  prop: string;
  tag: string;
  socialLink?: string;
}

export interface ColorSwatch {
  name: string;
  subname: string;
  hex: string;
  textColor: string;
  meaning: string;
  application: string;
}

export interface AboutContent {
  headline: string;
  baiChoiHeritage: string;
  culturalValue: string;
  groupMotivation: string;
  youthMission: string;
  projectMessage: string;
  modernApproach: string;
}

export interface HeroContent {
  badge: string;
  titleLine1: string;
  titleLine2: string;
  slogan: string;
  desc: string;
  leftCharacterImg: string;
  rightCharacterImg: string;
  logoImg: string;
}

export interface HeritagePillar {
  step: string;
  title: string;
  desc: string;
}

export interface GameRuleStep {
  step: string;
  title: string;
  desc: string;
}

export interface HeritageSectionContent {
  badge: string;
  title: string;
  subtitle: string;
  unescoYear: string;
  unescoTitle: string;
  unescoSummary: string;
  pillars: HeritagePillar[];
  rulesBadge: string;
  rulesTitle: string;
  rulesIntro: string;
  rulesSteps: GameRuleStep[];
  chantTitle: string;
  chantDesc: string;
}

export interface ProjectCard {
  id: string;
  title: string;
  text: string;
}

export interface ProjectSectionContent {
  badge: string;
  title: string;
  titleHighlight: string;
  subtitle: string;
  overviewCards: ProjectCard[];
  teamSectionTitle: string;
  teamSectionSubtitle: string;
  merchSectionTitle: string;
  merchSectionSubtitle: string;
}

export interface TeamPhotoItem {
  id: string;
  title: string;
  eventName: string;
  date: string;
  image: string;
  caption: string;
}

export interface MerchItem {
  en?: Partial<Record<'name' | 'description' | 'category' | 'material' | 'price' | 'badge', string>>;
  id: string;
  name: string;
  category: string;
  price: string;
  material: string;
  image: string;
  description: string;
  badge?: string;
}

export interface GameSectionContent {
  badge: string;
  title: string;
  titleHighlight: string;
  desc: string;
}

export interface ContactInfo {
  fanpage: string;
  tiktok: string;
  email: string;
  phone: string;
  manager: string;
  tagline: string;
}

export interface SiteContent {
  hero: HeroContent;
  heritage: HeritageSectionContent;
  project: ProjectSectionContent;
  teamGallery: TeamPhotoItem[];
  merchandise: MerchItem[];
  gameSection: GameSectionContent;
  publications: Publication[];
  characters: CharacterItem[];
  contactInfo: ContactInfo;
  updatedAt: string;
}

export interface ApiSyncConfig {
  facebookPageId: string;
  facebookAccessTokenConfigured: boolean;
  tiktokAccountUsername: string;
  tiktokAccessTokenConfigured: boolean;
  lastSyncedAt?: string;
  nextSyncAt?: string;
  syncStatus: 'idle' | 'syncing' | 'success' | 'error';
  errorMessage?: string;
  autoSyncIntervalMinutes: number;
  realtimeConnected: boolean;
  totalSyncedCount: number;
}
