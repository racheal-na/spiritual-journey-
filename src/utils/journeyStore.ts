import trueBg from '../assets/image copy 2.png';
import maryImage from '../assets/image copy.png';
import worshipImage from '../assets/image.png';

import lalibelaImg from '../assets/lalibela.jpg';
import lalibelaColonnadeImg from '../assets/lalibela_colonnade.jpg';
import lalibelaInteriorImg from '../assets/lalibela_interior.jpg';

import axumImg from '../assets/axum.jpg';
import axumFaithfulImg from '../assets/axum_faithful.jpg';
import axumSunsetImg from '../assets/axum_sunset.jpg';

import debreLibanosImg from '../assets/debre_libanos.jpg';
import debreLibanosBridgeImg from '../assets/debre_libanos_bridge.jpg';
import debreLibanosFootpathImg from '../assets/debre_libanos_footpath.jpg';

import gondarImg from '../assets/gondar.jpg';
import gondarCeilingImg from '../assets/gondar_ceiling.jpg';
import gondarWallsImg from '../assets/gondar_walls.jpg';

import gishenMariamImg from '../assets/gishen_mariam.jpg';
import gishenPlateauImg from '../assets/gishen_plateau.jpg';
import gishenMonasteryImg from '../assets/gishen_monastery.jpg';

import type { Journey } from '../types/models';

export interface PlacePreset {
  key: string;
  nameEn: string;
  image: string;
  gallery: string[];
  defaultTitle: string;
  defaultDestination: string;
  defaultDeparture: string;
  defaultPurpose: string;
  defaultDescription: string;
  defaultPrice: number;
}

export const PLACE_GALLERIES = {
  bezawit: [trueBg, maryImage, worshipImage],
  lalibela: [lalibelaImg, lalibelaColonnadeImg, lalibelaInteriorImg],
  axum: [axumImg, axumFaithfulImg, axumSunsetImg],
  debre_libanos: [debreLibanosImg, debreLibanosBridgeImg, debreLibanosFootpathImg],
  gondar: [gondarImg, gondarCeilingImg, gondarWallsImg],
  gishen: [gishenMariamImg, gishenPlateauImg, gishenMonasteryImg],
};

export const PLACE_PRESETS: PlacePreset[] = [
  {
    key: 'bezawit',
    nameEn: 'Bezawit Mariam',
    image: trueBg,
    gallery: PLACE_GALLERIES.bezawit,
    defaultTitle: 'መንፈሳዊ ጉዞ ወደ ቤዛዊተ ማርያም ገዳም',
    defaultDestination: 'ቤዛዊተ ማርያም ገዳም (Bezawit Mariam Monastery)',
    defaultDeparture: 'የካ ሚካኤል (መገናኛ)',
    defaultPurpose: 'ጸሎት፣ መዝሙር፣ ምክረ አበው እና ጠበል',
    defaultDescription: 'ወደ ቤዛዊተ ማርያም ገዳም የሚደረግ የተቀናጀ መንፈሳዊ ጉዞ።',
    defaultPrice: 250,
  },
  {
    key: 'lalibela',
    nameEn: 'Lalibela',
    image: lalibelaImg,
    gallery: PLACE_GALLERIES.lalibela,
    defaultTitle: 'መንፈሳዊ ጉዞ ወደ ላሊበላ ውቅር አብያተ ክርስቲያናት',
    defaultDestination: 'ላሊበላ (Lalibela Rock-Hewn Churches)',
    defaultDeparture: 'አዲስ አበባ (Addis Ababa)',
    defaultPurpose: 'ታሪካዊ የቤተ ክርስቲያን ጉብኝት እና ጸሎት',
    defaultDescription: 'የቅዱስ ላሊበላን ውቅር አብያተ ክርስቲያናት ለመሳለም የተዘጋጀ መንፈሳዊ ጉዞ።',
    defaultPrice: 1850,
  },
  {
    key: 'axum',
    nameEn: 'Aksum Tsion',
    image: axumImg,
    gallery: PLACE_GALLERIES.axum,
    defaultTitle: 'መንፈሳዊ ጉዞ ወደ አክሱም ጽዮን ማርያም',
    defaultDestination: 'አክሱም ጽዮን (Aksum Tsion Mariam)',
    defaultDeparture: 'አዲስ አበባ (Addis Ababa)',
    defaultPurpose: 'የንግሥ በዓል፣ ታሪካዊ ቅርስ ጉብኝት እና ጸሎት',
    defaultDescription: 'ወደ ርእሰ አድባራት አክሱም ጽዮን ማርያም የሚደረግ መንፈሳዊ ጉዞ።',
    defaultPrice: 2400,
  },
  {
    key: 'debre_libanos',
    nameEn: 'Debre Libanos',
    image: debreLibanosImg,
    gallery: PLACE_GALLERIES.debre_libanos,
    defaultTitle: 'መንፈሳዊ ጉዞ ወደ ደብረ ሊባኖስ ገዳም',
    defaultDestination: 'ደብረ ሊባኖስ ገዳም (Debre Libanos Monastery)',
    defaultDeparture: 'አዲስ አበባ (Addis Ababa)',
    defaultPurpose: 'የጻድቁ አቡነ ተክለ ሃይማኖት ገዳም ጉብኝት እና ጠበል',
    defaultDescription: 'ወደ ታላቁ የአቡነ ተክለ ሃይማኖት ገዳም ደብረ ሊባኖስ የሚደረግ መንፈሳዊ ጉዞ።',
    defaultPrice: 450,
  },
  {
    key: 'gondar',
    nameEn: 'Gondar',
    image: gondarImg,
    gallery: PLACE_GALLERIES.gondar,
    defaultTitle: 'መንፈሳዊ ጉዞ ወደ ጎንደር ደብረ ብርሃን ሥላሴ',
    defaultDestination: 'ጎንደር (Gondar — Debre Berhan Selassie)',
    defaultDeparture: 'አዲስ አበባ (Addis Ababa)',
    defaultPurpose: 'ታሪካዊ አብያተ ክርስቲያናት እና መንፈሳዊ ትምህርት',
    defaultDescription: 'ጥንታዊ የጎንደር አብያተ ክርስቲያናትን የምንጎበኝበት መንፈሳዊ ጉዞ።',
    defaultPrice: 1950,
  },
  {
    key: 'gishen',
    nameEn: 'Gishen Mariam',
    image: gishenMariamImg,
    gallery: PLACE_GALLERIES.gishen,
    defaultTitle: 'መንፈሳዊ ጉዞ ወደ ግሸን ደብረ ከርቤ ማርያም',
    defaultDestination: 'ግሸን ማርያም (Gishen Debre Kerbe)',
    defaultDeparture: 'አዲስ አበባ (Addis Ababa)',
    defaultPurpose: 'መንፈሳዊ ሱባኤ፣ ጸሎት እና የግማደ መስቀሉ ስፍራ',
    defaultDescription: 'ወደ ቅድስት ግሸን ደብረ ከርቤ ማርያም የሚደረግ የበረከት ጉዞ።',
    defaultPrice: 1400,
  },
];

const IMAGES_STORAGE_KEY = 'sj_journey_images_v3';
const STORE_JOURNEYS_KEY = 'sj_store_journeys_v3';

function buildDefaultStoreJourneys(): Journey[] {
  const now = new Date();
  const daysFromNow = (days: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() + days);
    return d.toISOString();
  };

  return [
    {
      id: 'store-bezawit-mariam',
      title: 'መንፈሳዊ ጉዞ ወደ ቤዛዊተ ማርያም ገዳም',
      description:
        'የክርስቶስ ፀጋና ሰላም ከእናንተ ጋር ይሁን ዉድ የእግዚአብሄር ቤተሰቦች። ለመስከረም 10 ወደ ቤዛዊተ ማርያም ገዳም አጭር መንፈሳዊ ጉዞ ስላዘጋጀን ለእሑድ ጊዜዎን መድበው እንዲጠብቁን በእግዚአብሔር ስም እንጠይቃለን።',
      spiritualPurpose: 'መዝሙር፣ ጥምቀት (ጠበል)፣ ምክረ አበው እና ኣጋፔ',
      departureLocation: 'የካ ሚካኤል (መገናኛ)',
      destination: 'ቤዛዊተ ማርያም ገዳም (Bezawit Mariam Monastery)',
      journeyDate: daysFromNow(6),
      departureTime: 'ጠዋት 1፡00 (7:00 AM)',
      price: 250,
      totalCapacity: 50,
      availableCapacity: 42,
      status: 'ACTIVE',
      imageUrl: trueBg,
    },
    {
      id: 'store-debre-libanos',
      title: 'መንፈሳዊ ጉዞ ወደ ደብረ ሊባኖስ ገዳም',
      description: 'ወደ ታላቁ የጻድቁ አቡነ ተክለ ሃይማኖት ገዳም ደብረ ሊባኖስ የሚደረግ የአንድ ቀን መንፈሳዊ ጉዞ።',
      spiritualPurpose: 'የገዳም ጉብኝት፣ ጸሎት እና ጠበል',
      departureLocation: 'አዲስ አበባ (Addis Ababa)',
      destination: 'ደብረ ሊባኖስ ገዳም (Debre Libanos Monastery)',
      journeyDate: daysFromNow(10),
      departureTime: 'ጠዋት 12:00 (6:00 AM)',
      price: 450,
      totalCapacity: 50,
      availableCapacity: 34,
      status: 'ACTIVE',
      imageUrl: debreLibanosImg,
    },
    {
      id: 'store-lalibela',
      title: 'መንፈሳዊ ጉዞ ወደ ላሊበላ ውቅር አብያተ ክርስቲያናት',
      description: 'የቅዱስ ላሊበላን ውቅር አብያተ ክርስቲያናትና የቅዱስ ጊዮርጊስን ታሪካዊ ስፍራ ለመሳለም የተዘጋጀ ጉዞ።',
      spiritualPurpose: 'ታሪካዊ አብያተ ክርስቲያናት እና ጸሎት',
      departureLocation: 'አዲስ አበባ (Addis Ababa)',
      destination: 'ላሊበላ (Lalibela Rock-Hewn Churches)',
      journeyDate: daysFromNow(22),
      departureTime: 'ጠዋት 11:30 (5:30 AM)',
      price: 1850,
      totalCapacity: 45,
      availableCapacity: 28,
      status: 'ACTIVE',
      imageUrl: lalibelaImg,
    },
    {
      id: 'store-axum',
      title: 'መንፈሳዊ ጉዞ ወደ አክሱም ጽዮን ማርያም',
      description: 'ወደ ርእሰ አድባራት አክሱም ጽዮን ማርያም የሚደረግ መንፈሳዊ ጉዞ።',
      spiritualPurpose: 'የንግሥ በዓል፣ ታሪካዊ ቅርስ ጉብኝት እና ጸሎት',
      departureLocation: 'አዲስ አበባ (Addis Ababa)',
      destination: 'አክሱም ጽዮን (Aksum Tsion Mariam)',
      journeyDate: daysFromNow(35),
      departureTime: 'ጠዋት 11:00 (5:00 AM)',
      price: 2400,
      totalCapacity: 40,
      availableCapacity: 22,
      status: 'ACTIVE',
      imageUrl: axumImg,
    },
    {
      id: 'store-gishen',
      title: 'መንፈሳዊ ጉዞ ወደ ግሸን ደብረ ከርቤ ማርያም',
      description: 'ወደ ቅድስት ግሸን ደብረ ከርቤ ማርያም የሚደረግ የተቀደሰ የበረከት ጉዞ።',
      spiritualPurpose: 'መንፈሳዊ ሱባኤ፣ ጸሎት እና የግማደ መስቀሉ ስፍራ',
      departureLocation: 'አዲስ አበባ (Addis Ababa)',
      destination: 'ግሸን ማርያም (Gishen Debre Kerbe)',
      journeyDate: daysFromNow(45),
      departureTime: 'ጠዋት 12:00 (6:00 AM)',
      price: 1400,
      totalCapacity: 50,
      availableCapacity: 41,
      status: 'ACTIVE',
      imageUrl: gishenMariamImg,
    },
    {
      id: 'store-gondar',
      title: 'መንፈሳዊ ጉዞ ወደ ጎንደር ደብረ ብርሃን ሥላሴ',
      description: 'ጥንታዊ የጎንደር አብያተ ክርስቲያናትን የምንጎበኝበት መንፈሳዊ ጉዞ።',
      spiritualPurpose: 'ታሪካዊ አብያተ ክርስቲያናት እና መንፈሳዊ ትምህርት',
      departureLocation: 'አዲስ አበባ (Addis Ababa)',
      destination: 'ጎንደር (Gondar — Debre Berhan Selassie)',
      journeyDate: daysFromNow(-18),
      departureTime: 'ጠዋት 12:00 (6:00 AM)',
      price: 1950,
      totalCapacity: 40,
      availableCapacity: 0,
      status: 'COMPLETED',
      imageUrl: gondarImg,
    },
  ];
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

export function getSavedJourneyImages(): Record<string, string> {
  return readJson<Record<string, string>>(IMAGES_STORAGE_KEY, {});
}

export function saveJourneyImage(journeyId: string, title: string, destination: string, imageUrl: string): void {
  const map = getSavedJourneyImages();
  if (journeyId) map[journeyId] = imageUrl;
  map[`${title.trim().toLowerCase()}::${destination.trim().toLowerCase()}`] = imageUrl;
  writeJson(IMAGES_STORAGE_KEY, map);
}

export function getStoreJourneys(): Journey[] {
  const existing = localStorage.getItem(STORE_JOURNEYS_KEY);
  if (!existing) {
    const defaults = buildDefaultStoreJourneys();
    writeJson(STORE_JOURNEYS_KEY, defaults);
    return defaults;
  }
  return readJson<Journey[]>(STORE_JOURNEYS_KEY, []);
}

export function addStoreJourney(journey: Journey): void {
  const current = getStoreJourneys();
  writeJson(STORE_JOURNEYS_KEY, [journey, ...current.filter((j) => j.id !== journey.id)]);
  if (journey.imageUrl) {
    saveJourneyImage(journey.id, journey.title, journey.destination, journey.imageUrl);
  }
}

export function updateStoreJourney(id: string, patch: Partial<Journey>): Journey | null {
  const list = getStoreJourneys();
  const idx = list.findIndex((j) => j.id === id);
  if (idx === -1) return null;
  const updated = { ...list[idx], ...patch };
  list[idx] = updated;
  writeJson(STORE_JOURNEYS_KEY, list);
  return updated;
}

export function removeStoreJourney(id: string): void {
  writeJson(
    STORE_JOURNEYS_KEY,
    getStoreJourneys().filter((j) => j.id !== id)
  );
}

export function resetDefaultStoreJourneys(): Journey[] {
  const defaults = buildDefaultStoreJourneys();
  writeJson(STORE_JOURNEYS_KEY, defaults);
  return defaults;
}

export function resolvePlaceGalleryByText(
  title: string,
  destination: string,
  purpose = ''
): string[] | undefined {
  const text = `${title} ${destination} ${purpose}`.toLowerCase();
  if (/lalibela|ላሊበላ|giyorgis|ጊዮርጊስ/.test(text)) return PLACE_GALLERIES.lalibela;
  if (/aksum|axum|አክሱም|tsion|ጽዮን/.test(text)) return PLACE_GALLERIES.axum;
  if (/debre libanos|ደብረ ሊባኖስ|libanos/.test(text)) return PLACE_GALLERIES.debre_libanos;
  if (/gondar|ጎንደር|berhan selassie|ብርሃን ሥላሴ/.test(text)) return PLACE_GALLERIES.gondar;
  if (/gishen|ግሸን|debre kerbe|ከርቤ/.test(text)) return PLACE_GALLERIES.gishen;
  if (/bezawit|ቤዛዊተ|bahir dar|ባሕር ዳር/.test(text)) return PLACE_GALLERIES.bezawit;
  return undefined;
}

export function resolvePlaceImageByText(title: string, destination: string, purpose = ''): string | undefined {
  return resolvePlaceGalleryByText(title, destination, purpose)?.[0];
}

export function mergeWithJourneyStore(backendJourneys: Journey[]): Journey[] {
  const imageMap = getSavedJourneyImages();
  const storeJourneys = getStoreJourneys();
  const attachImage = (j: Journey): Journey => {
    const composite = `${j.title.trim().toLowerCase()}::${j.destination.trim().toLowerCase()}`;
    const candidate = imageMap[j.id] || imageMap[composite] || j.imageUrl;
    const isExternalOrData =
      typeof candidate === 'string' &&
      (candidate.startsWith('data:') || candidate.startsWith('http://') || candidate.startsWith('https://'));
    const freshBundled = resolvePlaceImageByText(j.title, j.destination, j.spiritualPurpose);
    return {
      ...j,
      imageUrl: isExternalOrData ? candidate : freshBundled || candidate,
    };
  };
  const hydrated = backendJourneys.map(attachImage);
  const seenIds = new Set(hydrated.map((j) => j.id));
  const seenTitles = new Set(hydrated.map((j) => j.title.trim().toLowerCase()));
  return [
    ...hydrated,
    ...storeJourneys
      .filter((s) => !seenIds.has(s.id) && !seenTitles.has(s.title.trim().toLowerCase()))
      .map(attachImage),
  ];
}

export function compressImageFileToDataUrl(file: File, maxWidth = 960, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('Invalid image file'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.readAsDataURL(file);
  });
}
