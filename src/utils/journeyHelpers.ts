import trueBg from '../assets/image copy 2.png';
import maryImage from '../assets/image copy.png';
import worshipImage from '../assets/image.png';
import { PLACE_GALLERIES, resolvePlaceGalleryByText } from './journeyStore';
import type {
  DestinationSummary,
  EnrichedJourney,
  Journey,
  JourneyCategoryId,
  JourneyLifecycle,
} from '../types/models';

export const ASSETS = {
  heroBg: trueBg,
  maryImage,
  worshipImage,
};

export interface JourneyCategoryMeta {
  id: JourneyCategoryId;
  titleAm: string;
  titleEn: string;
  descriptionAm: string;
  descriptionEn: string;
}

export const JOURNEY_CATEGORIES: JourneyCategoryMeta[] = [
  {
    id: 'MONASTERY_VISITS',
    titleAm: 'የገዳማት ጉብኝት',
    titleEn: 'Monastery Visits',
    descriptionAm: 'ወደ ታላላቅ ገዳማት የሚደረጉ የበረከት፣ የጸሎት እና የጠበል ጉዞዎች።',
    descriptionEn: 'Sacred pilgrimages to historic Ethiopian Orthodox monasteries.',
  },
  {
    id: 'CHURCH_VISITS',
    titleAm: 'የአብያተ ክርስቲያናት ጉዞ',
    titleEn: 'Church Visits',
    descriptionAm: 'ወደ ጥንታውያን እና ታዋቂ አብያተ ክርስቲያናት የሚዘጋጁ መንፈሳዊ ጉዞዎች።',
    descriptionEn: 'Organized group visits to revered churches across Ethiopia.',
  },
  {
    id: 'HISTORICAL_RELIGIOUS',
    titleAm: 'ታሪካዊ መንፈሳዊ ስፍራዎች',
    titleEn: 'Historical Religious Sites',
    descriptionAm: 'የኢትዮጵያ ኦርቶዶክስ ተዋሕዶ ቅርሶችንና ታሪካዊ ገዳማትን መጎብኘት።',
    descriptionEn: 'Explore centuries-old rock-hewn churches and heritage.',
  },
  {
    id: 'SPIRITUAL_RETREATS',
    titleAm: 'መንፈሳዊ ሱባኤ እና ጸሎት',
    titleEn: 'Spiritual Retreats',
    descriptionAm: 'ከዕለት ተዕለት ጫጫታ በመራቅ በጸሎትና በተመስጦ የሚታደስበት ጉዞ።',
    descriptionEn: 'Quiet spiritual retreats dedicated to prayer and renewal.',
  },
  {
    id: 'RELIGIOUS_FESTIVALS',
    titleAm: 'ዓመታዊ በዓላት (ንግሥ)',
    titleEn: 'Religious Festivals',
    descriptionAm: 'ለታላላቅ ዓመታዊ የንግሥ በዓላት የሚዘጋጁ የጋራ የጉዞ መርሐ-ግብሮች።',
    descriptionEn: 'Communal pilgrimages for annual Orthodox feast days.',
  },
  {
    id: 'EDUCATIONAL_PROGRAMS',
    titleAm: 'መንፈሳዊ ትምህርትና ምክረ አበው',
    titleEn: 'Spiritual Education',
    descriptionAm: 'ምክረ አበው፣ የወጣቶች ጉባኤያት እና የቃለ እግዚአብሔር መርሐ-ግብሮች።',
    descriptionEn: 'Teachings from church fathers and youth fellowships.',
  },
];

const ETHIOPIA_GEO_MATCHES = [
  { keywords: ['bezawit', 'ቤዛዊተ', 'bahir dar', 'ባሕር ዳር', 'tana', 'ጣና'], lat: 11.5742, lng: 37.3914, regionAm: 'አማራ ክልል (ባሕር ዳር)', regionEn: 'Amhara Region (Bahir Dar)' },
  { keywords: ['debre libanos', 'ደብረ ሊባኖስ', 'libanos'], lat: 9.7119, lng: 38.8475, regionAm: 'ኦሮሚያ (ሰሜን ሸዋ)', regionEn: 'Oromia (North Shewa)' },
  { keywords: ['lalibela', 'ላሊበላ'], lat: 12.0319, lng: 39.0476, regionAm: 'አማራ ክልል (ላስታ)', regionEn: 'Amhara Region (Lasta)' },
  { keywords: ['axum', 'aksum', 'አክሱም'], lat: 14.1313, lng: 38.7206, regionAm: 'ትግራይ ክልል (አክሱም)', regionEn: 'Tigray Region (Axum)' },
  { keywords: ['gondar', 'ጎንደር'], lat: 12.603, lng: 37.4521, regionAm: 'አማራ ክልል (ጎንደር)', regionEn: 'Amhara Region (Gondar)' },
  { keywords: ['gishen', 'ግሸን'], lat: 11.4917, lng: 39.3547, regionAm: 'አማራ ክልል (ደቡብ ወሎ)', regionEn: 'Amhara Region (South Wollo)' },
  { keywords: ['zuqualla', 'ዝቋላ', 'bishoftu', 'ቢሾፍቱ'], lat: 8.545, lng: 38.866, regionAm: 'ኦሮሚያ (ምሥራቅ ሸዋ)', regionEn: 'Oromia (East Shewa)' },
  { keywords: ['kulubi', 'ቁልቢ', 'harar', 'ሐረር'], lat: 9.4233, lng: 41.6761, regionAm: 'ኦሮሚያ / ሐረር', regionEn: 'Oromia / Harar' },
  { keywords: ['entoto', 'እንጦጦ', 'yeka', 'የካ', 'addis', 'አዲስ አበባ'], lat: 9.054, lng: 38.7636, regionAm: 'አዲስ አበባ', regionEn: 'Addis Ababa' },
];

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function resolveCoordinates(destination: string, departureLocation: string, indexSeed = 0) {
  const combined = `${destination} ${departureLocation}`.toLowerCase();
  const matched = ETHIOPIA_GEO_MATCHES.find((g) => g.keywords.some((kw) => combined.includes(kw)));
  if (matched) {
    return { lat: matched.lat, lng: matched.lng, regionAm: matched.regionAm, regionEn: matched.regionEn };
  }
  const offsetLat = ((indexSeed % 5) - 2) * 0.45;
  const offsetLng = (((indexSeed + 2) % 5) - 2) * 0.55;
  return {
    lat: 9.03 + offsetLat,
    lng: 38.74 + offsetLng,
    regionAm: destination || 'ኢትዮጵያ',
    regionEn: destination || 'Ethiopia',
  };
}

export function classifyJourneyLifecycle(journey: Journey, referenceNow = new Date()): JourneyLifecycle {
  if (journey.status === 'COMPLETED') return 'COMPLETED';
  const jDate = new Date(journey.journeyDate);
  if (Number.isNaN(jDate.getTime())) return 'UPCOMING';

  const startOfToday = new Date(referenceNow);
  startOfToday.setHours(0, 0, 0, 0);
  const endOfToday = new Date(referenceNow);
  endOfToday.setHours(23, 59, 59, 999);

  if (jDate >= startOfToday && jDate <= endOfToday) return 'ONGOING';
  if (jDate < startOfToday) return 'COMPLETED';
  return 'UPCOMING';
}

export function inferJourneyCategories(journey: Journey): {
  primary: JourneyCategoryId;
  secondary: JourneyCategoryId[];
} {
  const text = `${journey.title} ${journey.description} ${journey.spiritualPurpose} ${journey.destination}`.toLowerCase();
  const matches: JourneyCategoryId[] = [];
  if (/ገዳም|monastery|bezawit|ቤዛዊተ|libanos|ሊባኖስ|gishen|ግሸን|tana|ጣና|zuqualla|ዝቋላ/.test(text)) matches.push('MONASTERY_VISITS');
  if (/ቤተ ክርስቲያን|church|cathedral|ማርያም|ሚካኤል|ጊዮርጊስ|ገብርኤል|selassie|ስላሴ/.test(text)) matches.push('CHURCH_VISITS');
  if (/ታሪካዊ|historical|heritage|lalibela|ላሊበላ|axum|አክሱም|gondar|ጎንደር|ancient/.test(text)) matches.push('HISTORICAL_RELIGIOUS');
  if (/ሱባኤ|retreat|ጸሎት|prayer|fasting|መሐረነ/.test(text)) matches.push('SPIRITUAL_RETREATS');
  if (/በዓል|festival|ንግሥ|ጥምቀት|timket|meskel|መስቀል|hidar|ኅዳር/.test(text)) matches.push('RELIGIOUS_FESTIVALS');
  if (/ትምህርት|education|ተማሪ|student|ምክረ አበው|teaching|መርሐ-ግብር|program/.test(text)) matches.push('EDUCATIONAL_PROGRAMS');
  if (matches.length === 0) matches.push('MONASTERY_VISITS');
  return { primary: matches[0], secondary: matches };
}

const FALLBACK_GALLERIES = [
  PLACE_GALLERIES.bezawit,
  PLACE_GALLERIES.debre_libanos,
  PLACE_GALLERIES.lalibela,
  PLACE_GALLERIES.axum,
  PLACE_GALLERIES.gishen,
  PLACE_GALLERIES.gondar,
];

export function enrichJourneys(journeys: Journey[]): EnrichedJourney[] {
  return journeys.map((j, idx) => {
    const lifecycle = classifyJourneyLifecycle(j);
    const { primary, secondary } = inferJourneyCategories(j);
    const placeGallery =
      resolvePlaceGalleryByText(j.title, j.destination, j.spiritualPurpose) ||
      FALLBACK_GALLERIES[idx % FALLBACK_GALLERIES.length];
    const coverImage = j.imageUrl || placeGallery[0];
    const galleryImages = Array.from(new Set([coverImage, ...placeGallery]));
    return {
      ...j,
      lifecycle,
      category: primary,
      secondaryCategories: secondary,
      coverImage,
      galleryImages,
      coordinates: resolveCoordinates(j.destination, j.departureLocation, idx),
    };
  });
}

export function buildDestinations(journeys: EnrichedJourney[]): DestinationSummary[] {
  const map = new Map<string, DestinationSummary>();
  for (const j of journeys) {
    const key = j.destination.trim();
    const existing = map.get(key);
    if (existing) {
      existing.journeyCount += 1;
      if (j.lifecycle === 'UPCOMING') existing.upcomingCount += 1;
      existing.journeys.push(j);
    } else {
      map.set(key, {
        name: key,
        location: j.coordinates.regionEn,
        description: j.spiritualPurpose || j.description,
        image: j.coverImage,
        journeyCount: 1,
        upcomingCount: j.lifecycle === 'UPCOMING' ? 1 : 0,
        coordinates: j.coordinates,
        journeys: [j],
      });
    }
  }
  return Array.from(map.values()).sort((a, b) => b.journeyCount - a.journeyCount);
}

export function formatJourneyDate(dateStr: string): string {
  try {
    const date = new Date(dateStr);
    if (Number.isNaN(date.getTime())) return dateStr;
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

export function getCategoryMeta(categoryId: JourneyCategoryId): JourneyCategoryMeta {
  return JOURNEY_CATEGORIES.find((c) => c.id === categoryId) || JOURNEY_CATEGORIES[0];
}
