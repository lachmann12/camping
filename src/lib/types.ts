export interface Park {
  id: string;
  name: string;
  contractCode: string;
  parkId: number;
  baseUrl: string;
  staticCdn: string;
  slug: string;
  region: string;
}

export interface AvailabilitySlot {
  siteId: string;
  siteName: string;
  date: string;
  dateLabel: string;
  lengthOfStay: number;
  bookUrl: string;
}

export interface SiteAvailability {
  siteId: string;
  siteName: string;
  loop: string;
  siteType: string;
  maxPeople: string;
  slots: AvailabilitySlot[];
}

export interface MatrixResponse {
  parkId: number;
  startDate: string;
  startIdx: number;
  availableCount: number;
  totalCount: number;
  pageFrom: number;
  pageTo: number;
  sites: SiteAvailability[];
}

export interface SearchSite {
  siteId: string;
  siteName: string;
  loop: string;
  siteType: string;
  maxPeople: string;
  status: 'available' | 'unavailable';
  bookUrl?: string;
  priceFrom?: string;
  siteTypeIcon?: string;
  imageUrl?: string;
  imageFallback?: string;
}

export interface SearchResponse {
  parkId: number;
  startIdx: number;
  parkImageUrl?: string;
  availableCount: number;
  totalCount: number;
  pageFrom: number;
  pageTo: number;
  arrival: string;
  nights: number;
  sites: SearchSite[];
}

export type ViewMode = 'matrix' | 'search' | 'weekends' | 'fri-sun';

export type WeekendTripType = 'fri-sat' | 'sat-sun' | 'fri-sun';

export interface WeekendTripResult {
  type: WeekendTripType;
  label: string;
  arrival: string;
  departure: string;
  nights: number;
  availableCount: number;
  totalCount: number;
}

export interface WeekendBlock {
  friday: string;
  saturday: string;
  label: string;
  trips: WeekendTripResult[];
  bestAvailable: number;
}

export interface WeekendScanResponse {
  parkId: number;
  weeks: number;
  scannedAt: string;
  weekends: WeekendBlock[];
}

export interface SitePhoto {
  thumbUrl: string;
  largeUrl: string;
  alt?: string;
}

export interface SiteMapPosition {
  x: number;
  y: number;
}

export interface SiteDetails {
  parkId: number;
  siteId: string;
  siteName: string;
  loop: string;
  siteType: string;
  photos: SitePhoto[];
  mapPosition: SiteMapPosition | null;
  latitude: number | null;
  longitude: number | null;
  attributes: Record<string, string>;
  detailUrl: string;
}

export interface SiteMapSvg {
  parkId: number;
  base: string;
  icons: string;
}