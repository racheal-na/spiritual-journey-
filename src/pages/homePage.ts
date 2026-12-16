import { journeyApi } from '../api/client';
import type {
  DestinationSummary,
  EnrichedJourney,
  JourneyCategoryId,
  JourneyFilterState,
} from '../types/models';
import { authStore } from '../utils/authStore';
import { svgIcon } from '../utils/icons';
import {
  ASSETS,
  JOURNEY_CATEGORIES,
  buildDestinations,
  enrichJourneys,
  escapeHtml,
  formatJourneyDate,
  getCategoryMeta,
} from '../utils/journeyHelpers';
import { mergeWithJourneyStore } from '../utils/journeyStore';

const FAQ_ITEMS = [
  {
    qAm: 'መንፈሳዊ ጉዞ ምንድን ነው?',
    qEn: 'What is a spiritual journey?',
    aAm: 'መንፈሳዊ ጉዞ ምእመናን በጋራ ወደ ገዳማት፣ አብያተ ክርስቲያናትና ታሪካዊ ቅዱሳት ስፍራዎች በመጓዝ ጸሎት፣ መዝሙር፣ ምክረ አበው እና ጠበል የሚካፈሉበት የተቀናጀ የበረከት መርሐ-ግብር ነው።',
    aEn: 'An organized pilgrimage where believers travel together to monasteries, historic churches, and retreats for prayer, hymnody, and teachings.',
  },
  {
    qAm: 'እንዴት መመዝገብ እችላለሁ?',
    qEn: 'How can I register?',
    aAm: 'በመጀመሪያ «Register» በመጫን ሂሳብ ይፍጠሩ ወይም ይግቡ። ከዚያም የሚፈልጉትን ጉዞ መርጠው የተሳፋሪዎችን ዝርዝር ያስገቡና የክፍያ ስክሪንሾት ይላኩ።',
    aEn: 'Create an account or log in, pick a journey from Upcoming Journeys, enter passenger details, and upload your payment screenshot.',
  },
  {
    qAm: 'የምዝገባና የትኬት ዋጋ ስንት ነው?',
    qEn: 'How much does registration cost?',
    aAm: 'ዋጋው እንደየጉዞው ይለያያል (ለምሳሌ የቤዛዊተ ማርያም ጉዞ 250 ብር ነው)። ትክክለኛው ዋጋ በእያንዳንዱ የጉዞ ካርድ ላይ ይታያል።',
    aEn: 'Prices vary by destination (for example, 250 ETB for Bezawit Mariam) and are listed on every journey card.',
  },
  {
    qAm: 'በቴሌብር (Telebirr) እንዴት መክፈል እችላለሁ?',
    qEn: 'How can I pay using Telebirr?',
    aAm: 'ወደ ቴሌብር ቁጥር 0942027483 (Rahel Brhane) ገንዘቡን ያስተላልፉና የደረሰኙን ስክሪንሾት በዳሽቦርድዎ ይላኩ።',
    aEn: 'Transfer via Telebirr to 0942027483 (Rahel Brhane) and upload the confirmation screenshot on Submit Payment.',
  },
  {
    qAm: 'በንግድ ባንክ (CBE) እንዴት መክፈል እችላለሁ?',
    qEn: 'How can I pay using CBE?',
    aAm: 'ወደ CBE አካውንት 1000748442379 (Rahel Brhane) ያስተላልፉና የደረሰኙን ስክሪንሾት ይጫኑ።',
    aEn: 'Send the total amount to CBE 1000748442379 (Rahel Brhane) and upload the receipt screenshot.',
  },
  {
    qAm: 'ለብዙ ጉዞዎች ወይም ለብዙ ተሳፋሪዎች መመዝገብ እችላለሁ?',
    qEn: 'Can I register for multiple journeys?',
    aAm: 'አዎ! በአንድ ሂሳብ ለተለያዩ ጉዞዎች መመዝገብ እና በአንድ ምዝገባ ውስጥ ብዙ ተሳፋሪዎችን መጨመር ይችላሉ።',
    aEn: 'Yes, you can register for multiple journeys and add multiple passengers per booking.',
  },
  {
    qAm: 'ምዝገባዬን እንዴት መሰረዝ እችላለሁ?',
    qEn: 'How can I cancel my registration?',
    aAm: 'የቦታ ማስያዣ ቁጥርዎን በመያዝ በስልክ ቁጥር 0996947722 አስተባባሪዎቻችንን ያነጋግሩ።',
    aEn: 'Contact the coordination desk at 0996947722 with your booking reference number (#BK-...).',
  },
  {
    qAm: 'ለጉዞው ምን ይዤ መምጣት አለብኝ?',
    qEn: 'What should I bring?',
    aAm: 'የተረጋገጠውን የትኬት ቁጥር እና QR ኮድ፣ ነጠላ/ጋቢ፣ ምቹ ጫማ፣ መታወቂያ፣ የጸሎት መጽሐፍና ውሃ ይዘው ይምጡ።',
    aEn: 'Bring your digital ticket & QR code on your phone, Netela/Gabi, comfortable walking shoes, ID, prayer book, and water.',
  },
];

const INSPIRATION_TABS = [
  {
    label: 'የዕለቱ ቃል • Bible Verses',
    items: [
      { title: 'መዝሙረ ዳዊት 83:1-2 (Psalm 84:1-2)', am: '«የሠራዊት ጌታ ሆይ፥ ማደሪያዎችህ እንዴት የተወደዱ ናቸው! ነፍሴ የእግዚአብሔርን አደባባይ ትናፍቃለች።»', en: '"How lovely is your dwelling place, O Lord of hosts! My soul longs for the courts of the Lord."' },
      { title: 'መዝሙረ ዳዊት 121:1 (Psalm 122:1)', am: '«ወደ እግዚአብሔር ቤት እንሂድ ባሉኝ ጊዜ ደስ አለኝ።»', en: '"I was glad when they said to me, Let us go to the house of the Lord!"' },
      { title: 'ማቴዎስ 11:28 (Matthew 11:28)', am: '«እናንተ ደካሞች ሸክማችሁ የከበደ ሁሉ፥ ወደ እኔ ኑ፥ እኔም አሳርፋችኋለሁ።»', en: '"Come to me, all who labor and are heavy laden, and I will give you rest."' },
    ],
  },
  {
    label: 'የቅዱሳን ታሪክ • Saints',
    items: [
      { title: 'አቡነ ተክለ ሃይማኖት (Abune Tekle Haymanot)', am: 'የደብረ ሊባኖስ ገዳም መሥራችና የኢትዮጵያ ሐዋርያ፣ በጸሎትና በትህትና የነፍስን ጽናት ያስተማሩ ታላቅ አባት።', en: 'Founder of Debre Libanos Monastery, remembered for steadfast prayer and humility.' },
      { title: 'ቅዱስ ያሬድ (Saint Yared)', am: 'የኢትዮጵያ ኦርቶዶክስ ተዋሕዶ ቤተ ክርስቲያን የዜማ ሊቅ፤ ድጓና ዝማሬ መዋሥዕትን የደረሱ።', en: 'Scholar of Ethiopian Orthodox sacred music whose hymns uplift every pilgrimage.' },
    ],
  },
  {
    label: 'ትምህርት • Teachings',
    items: [
      { title: 'የመንፈሳዊ ጉዞ ዓላማ (Purpose of Pilgrimage)', am: 'መንፈሳዊ ጉዞ ልብን ከዓለም ጭንቀት አርቆ ከፈጣሪ ጋር በጸሎትና በፍቅር የምንገናኝበት የንስሐ ጉዞ ነው።', en: 'A pilgrimage of repentance, Christian fellowship (Agape), and spiritual renewal.' },
      { title: 'በሕብረት መጸለይ (Communal Prayer)', am: '«ሁለት ወይም ሦስት በስሜ በሚሰበሰቡበት በዚያ በመካከላቸው እገኛለሁ»።', en: 'Walking and praying together strengthens Christian love and unity.' },
    ],
  },
];

function projectToSvg(lat: number, lng: number) {
  const x = ((lng - 32.8) / (48.2 - 32.8)) * 600;
  const y = ((15.2 - lat) / (15.2 - 3.2)) * 460;
  return { x: Math.max(40, Math.min(560, x)), y: Math.max(40, Math.min(420, y)) };
}

function renderJourneyCardHtml(j: EnrichedJourney): string {
  const cat = getCategoryMeta(j.category);
  const isSoldOut = j.availableCapacity <= 0;
  const isCompleted = j.lifecycle === 'COMPLETED';
  const isOngoing = j.lifecycle === 'ONGOING';
  const seatPct = j.totalCapacity > 0 ? Math.min(100, Math.round((j.availableCapacity / j.totalCapacity) * 100)) : 0;

  let statusBadge = `<span class="badge badge-open">ምዝገባ ክፍት • Open</span>`;
  if (isCompleted) statusBadge = `<span class="badge badge-completed">ተጠናቋል • Completed</span>`;
  else if (isOngoing) statusBadge = `<span class="badge badge-ongoing">በመካሄድ ላይ • Ongoing</span>`;
  else if (isSoldOut) statusBadge = `<span class="badge badge-soldout">ቦታ ሞልቷል • Sold Out</span>`;
  else if (j.availableCapacity <= 10) statusBadge = `<span class="badge badge-limited">ጥቂት ቦታ • Limited</span>`;

  const regPath = authStore.isAuthenticated
    ? `/dashboard?book=true&journeyId=${j.id}`
    : `/register?journeyId=${j.id}`;

  return `
    <article class="journey-card">
      <div class="journey-card-media">
        <img src="${j.coverImage}" alt="${escapeHtml(j.title)}" loading="lazy" />
        <div class="media-scrim"></div>
        <div class="media-top-badges">
          <span class="badge badge-soft">${escapeHtml(cat.titleEn)}</span>
          ${statusBadge}
        </div>
        <div class="media-bottom-info">
          <span style="font-size:0.78rem;color:#fde68a;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
            📍 ${escapeHtml(j.destination)}
          </span>
          <span class="price-tag mono">${j.price.toLocaleString()} ብር</span>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:2px;background:var(--color-border-soft);">
        ${j.galleryImages
          .slice(0, 3)
          .map(
            (img, idx) => `<img src="${img}" alt="${escapeHtml(j.destination)} photo ${idx + 1}" loading="lazy" style="width:100%;height:3.6rem;object-fit:cover;cursor:pointer;" data-gallery-id="${j.id}" />`
          )
          .join('')}
      </div>

      <div class="journey-card-body">
        <h4 style="font-size:1.15rem;font-weight:900;color:var(--color-primary);margin-bottom:0.35rem;">
          ${escapeHtml(j.title)}
        </h4>
        <p style="font-size:0.75rem;font-weight:700;color:var(--color-accent-hover);margin-bottom:0.6rem;">
          ${escapeHtml(cat.titleAm)} • ${escapeHtml(j.spiritualPurpose)}
        </p>
        <p style="font-size:0.86rem;color:var(--color-body-text);line-height:1.55;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">
          ${escapeHtml(j.description)}
        </p>

        <div class="journey-meta-box">
          <div class="meta-row">
            <span style="color:var(--color-muted);">📅 Date</span>
            <strong>${escapeHtml(formatJourneyDate(j.journeyDate))}</strong>
          </div>
          <div class="meta-row">
            <span style="color:var(--color-muted);">⏰ Time</span>
            <strong>${escapeHtml(j.departureTime)}</strong>
          </div>
          <div class="meta-row">
            <span style="color:var(--color-muted);">📍 From</span>
            <strong>${escapeHtml(j.departureLocation)}</strong>
          </div>
        </div>

        ${
          !isCompleted
            ? `
          <div style="margin-bottom:0.75rem;">
            <div class="meta-row" style="font-size:0.76rem;">
              <span style="color:var(--color-muted);">Available Seats</span>
              <strong class="mono">${j.availableCapacity} / ${j.totalCapacity}</strong>
            </div>
            <div class="seat-track">
              <div class="seat-fill" style="width:${Math.max(4, seatPct)}%;background:${
                isSoldOut ? 'var(--color-red)' : seatPct <= 25 ? '#f59e0b' : 'var(--color-emerald)'
              };"></div>
            </div>
          </div>
        `
            : ''
        }

        <div class="card-actions">
          <a href="/journeys/${j.id}" data-link="/journeys/${j.id}" class="btn btn-outline btn-sm">
            View Details ${svgIcon('arrow-right', 14)}
          </a>
          ${
            isCompleted
              ? `<button type="button" class="btn btn-primary btn-sm" data-gallery-id="${j.id}">View Gallery</button>`
              : isSoldOut
              ? `<button type="button" class="btn btn-sm" disabled style="background:#e2e8f0;color:#64748b;">Sold Out</button>`
              : `<a href="${regPath}" data-link="${regPath}" class="btn btn-accent btn-sm">${svgIcon('ticket', 14)} Register Now</a>`
          }
        </div>
      </div>
    </article>
  `;
}

export function renderHomePage(onNavigate: (path: string) => void): HTMLElement {
  const root = document.createElement('div');

  let allJourneys: EnrichedJourney[] = [];
  let destinations: DestinationSummary[] = [];
  let loading = true;
  let error = '';
  let filters: JourneyFilterState = {
    search: '',
    destination: '',
    category: '',
    date: '',
    maxPrice: '',
    availableOnly: false,
    sortBy: 'date_asc',
  };
  let selectedDestName = '';
  let mapZoom = 1;
  let activeInspTab = 0;
  let openFaqIdx: number | null = 0;
  let carouselIdx = 0;

  const aboutImages = [ASSETS.maryImage, ASSETS.worshipImage];

  const getFilteredUpcoming = () => {
    const q = filters.search.trim().toLowerCase();
    const maxP = filters.maxPrice ? Number(filters.maxPrice) : null;
    const minDate = filters.date ? new Date(filters.date) : null;
    const list = allJourneys
      .filter((j) => j.lifecycle === 'UPCOMING')
      .filter((j) => {
        if (q) {
          const text = `${j.title} ${j.destination} ${j.departureLocation} ${j.spiritualPurpose} ${j.description}`.toLowerCase();
          if (!text.includes(q)) return false;
        }
        if (filters.destination && j.destination.trim() !== filters.destination) return false;
        if (filters.category && j.category !== filters.category && !j.secondaryCategories.includes(filters.category)) return false;
        if (minDate && !Number.isNaN(minDate.getTime())) {
          const jd = new Date(j.journeyDate);
          jd.setHours(0, 0, 0, 0);
          minDate.setHours(0, 0, 0, 0);
          if (jd < minDate) return false;
        }
        if (maxP !== null && !Number.isNaN(maxP) && j.price > maxP) return false;
        if (filters.availableOnly && j.availableCapacity <= 0) return false;
        return true;
      });
    return list.sort((a, b) => {
      if (filters.sortBy === 'price_asc') return a.price - b.price;
      if (filters.sortBy === 'price_desc') return b.price - a.price;
      return new Date(a.journeyDate).getTime() - new Date(b.journeyDate).getTime();
    });
  };

  const openGalleryModal = (journey: EnrichedJourney) => {
    let idx = 0;
    const modal = document.createElement('div');
    modal.className = 'modal-backdrop';
    const renderImg = () => {
      const img = modal.querySelector('#gallery-active-img') as HTMLImageElement | null;
      if (img) img.src = journey.galleryImages[idx];
    };
    modal.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <div>
            <h4 style="font-weight:900;font-size:1.1rem;">${escapeHtml(journey.title)}</h4>
            <p style="font-size:0.78rem;color:var(--color-muted);">${escapeHtml(journey.destination)}</p>
          </div>
          <button type="button" class="icon-btn" id="close-gallery">✕</button>
        </div>
        <div style="background:#0f172a;height:360px;display:flex;align-items:center;justify-content:center;position:relative;">
          <img id="gallery-active-img" src="${journey.galleryImages[0]}" alt="" style="max-height:100%;max-width:100%;object-fit:contain;" />
          <button type="button" id="gal-prev" style="position:absolute;left:12px;background:rgba(0,0,0,0.6);color:#fff;border:none;border-radius:9999px;padding:0.5rem 0.75rem;">‹</button>
          <button type="button" id="gal-next" style="position:absolute;right:12px;background:rgba(0,0,0,0.6);color:#fff;border:none;border-radius:9999px;padding:0.5rem 0.75rem;">›</button>
        </div>
      </div>
    `;
    modal.querySelector('#close-gallery')?.addEventListener('click', () => modal.remove());
    modal.querySelector('#gal-prev')?.addEventListener('click', () => {
      idx = (idx - 1 + journey.galleryImages.length) % journey.galleryImages.length;
      renderImg();
    });
    modal.querySelector('#gal-next')?.addEventListener('click', () => {
      idx = (idx + 1) % journey.galleryImages.length;
      renderImg();
    });
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.remove();
    });
    document.body.appendChild(modal);
  };

  const render = () => {
    const upcoming = getFilteredUpcoming();
    const ongoing = allJourneys.filter((j) => j.lifecycle === 'ONGOING');
    const completed = allJourneys.filter((j) => j.lifecycle === 'COMPLETED');
    const featured = allJourneys.find((j) => j.lifecycle === 'UPCOMING') || allJourneys[0];

    const totalParticipants = allJourneys.reduce(
      (sum, j) => sum + Math.max(0, j.totalCapacity - j.availableCapacity),
      0
    );
    const hasFilters =
      Boolean(filters.search) ||
      Boolean(filters.destination) ||
      Boolean(filters.category) ||
      Boolean(filters.date) ||
      Boolean(filters.maxPrice) ||
      filters.availableOnly ||
      filters.sortBy !== 'date_asc';

    const selectedDest =
      destinations.find((d) => d.name === selectedDestName) || destinations[0] || null;

    const bookCta = authStore.isAuthenticated
      ? featured
        ? `/dashboard?book=true&journeyId=${featured.id}`
        : '/dashboard?book=true'
      : '/register';

    root.innerHTML = `
      <!-- 1. HERO SECTION -->
      <section class="hero-section">
        <div class="hero-bg" style="background-image:url('${ASSETS.heroBg}')"></div>
        <div class="hero-waves">
          <svg viewBox="0 0 1200 120" preserveAspectRatio="none">
            <path d="M0,0V46.29c47.79,22.2,103.59,32.17,158,28,70.36-5.37,136.33-33.31,206.8-37.5C438.64,32.43,512.34,53.67,583,72.05c69.27,18,138.3,24.88,209.4,13.08,36.15-6,69.85-17.84,104.45-29.34C989.49,25,1113-14.29,1200,52.47V0Z" opacity=".25" fill="#ba7512"></path>
            <path d="M0,0V5.63C149.93,59,314.09,71.32,475.83,42.57c43-7.64,84.23-20.12,127.61-26.46,59-8.63,112.48,12.24,165.56,35.4C827.93,77.22,886,95.24,951.2,90c86.53-7,172.46-45.71,248.8-84.81V0Z" fill="#0c396d"></path>
          </svg>
        </div>

        <div class="container">
          <div class="hero-content">
            <div class="hero-quote-pill">
              <span>†</span>
              <span>"ጥቀ ፍቁር አብያቲከ እግዚኦ" መዝ 83 — Spiritual Journey Platform</span>
            </div>
            <h1 class="hero-title">
              ${
                featured
                  ? `መንፈሳዊ ጉዞዎች <span class="hero-title-accent">${escapeHtml(featured.destination)}</span>`
                  : `መንፈሳዊ ጉዞ ወደ <span class="hero-title-accent">ቤዛዊተ ማርያም ገዳም</span>`
              }
            </h1>
            <p class="hero-desc">
              ${escapeHtml(
                featured?.description ||
                  'የክርስቶስ ፀጋና ሰላም ከእናንተ ጋር ይሁን ዉድ የእግዚአብሄር ቤተሰቦች። ለመስከረም 10 ወደ ቤዛዊተ ማርያም ገዳም አጭር መንፈሳዊ ጉዞ ስላዘጋጀን ለእሑድ ጊዜዎን መድበው እንዲጠብቁን በእግዚአብሔር ስም እንጠይቃለን።'
              )}
            </p>
            <p class="hero-desc-en">
              Discover, register, and embark on organized Ethiopian Orthodox pilgrimages to sacred monasteries, historic churches, and spiritual retreats.
            </p>
            <div class="hero-cta-row">
              <a href="${bookCta}" data-link="${bookCta}" class="btn btn-primary">
                ${svgIcon('ticket', 18)} ትኬት ይግዙ (Book Ticket) →
              </a>
              <a href="#journeys" class="btn btn-accent">
                ${svgIcon('compass', 18)} ጉዞዎችን ያስሱ (Explore Journeys)
              </a>
              <a href="#about" class="btn btn-outline">ተጨማሪ መረጃ</a>
            </div>
          </div>
        </div>
      </section>

      <!-- INFO BAR -->
      <section class="info-bar">
        <div class="container">
          <div class="info-bar-grid">
            <div class="info-bar-item">
              <div class="info-bar-icon">${svgIcon('calendar', 22)}</div>
              <div>
                <div style="font-weight:800;font-size:0.9rem;">ቀን (Next Date)</div>
                <div style="font-size:0.84rem;color:var(--color-muted);">${featured ? escapeHtml(formatJourneyDate(featured.journeyDate)) : 'እሑድ፣ መስከረም 10'}</div>
              </div>
            </div>
            <div class="info-bar-item">
              <div class="info-bar-icon">${svgIcon('mappin', 22)}</div>
              <div>
                <div style="font-weight:800;font-size:0.9rem;">መነሻ ቦታ (Departure)</div>
                <div style="font-size:0.84rem;color:var(--color-muted);">${escapeHtml(featured?.departureLocation || 'የካ ሚካኤል (መገናኛ)')}</div>
              </div>
            </div>
            <div class="info-bar-item">
              <div class="info-bar-icon">${svgIcon('clock', 22)}</div>
              <div>
                <div style="font-weight:800;font-size:0.9rem;">መነሻ ሰዓት (Time)</div>
                <div style="font-size:0.84rem;color:var(--color-muted);">${escapeHtml(featured?.departureTime || 'ጠዋት 1፡00')}</div>
              </div>
            </div>
            <div class="info-bar-item">
              <div class="info-bar-icon">${svgIcon('ticket', 22)}</div>
              <div>
                <div style="font-weight:800;font-size:0.9rem;">ዋጋ (Ticket Price)</div>
                <div style="font-size:0.84rem;font-weight:700;color:var(--color-muted);">${featured ? `${featured.price} ብር` : '250 ብር'}</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 2. PLATFORM STATISTICS -->
      <section class="section section-parchment" style="border-bottom:1px solid var(--color-border-soft);">
        <div class="container">
          <div class="section-header" style="margin-bottom:2rem;">
            <span class="section-kicker">Platform Overview • የጉዞዎች አጠቃላይ መረጃ</span>
            <h2 class="section-title">የመንፈሳዊ ጉዞዎች ስታቲስቲክስ (Platform Statistics)</h2>
          </div>
          <div class="grid-5">
            ${[
              { labelAm: 'ጠቅላላ ጉዞዎች', labelEn: 'Total Journeys', val: allJourneys.length, bg: '#0c396d', icon: 'compass' },
              { labelAm: 'መጪ ጉዞዎች', labelEn: 'Upcoming Journeys', val: allJourneys.filter((j) => j.lifecycle === 'UPCOMING').length, bg: '#ba7512', icon: 'calendar' },
              { labelAm: 'የተጠናቀቁ ጉዞዎች', labelEn: 'Completed Journeys', val: completed.length, bg: '#059669', icon: 'check' },
              { labelAm: 'ተሳታፊ ምእመናን', labelEn: 'Participants', val: totalParticipants, bg: '#d97706', icon: 'users' },
              { labelAm: 'ቅዱሳት መዳረሻዎች', labelEn: 'Destinations', val: destinations.length, bg: '#0369a1', icon: 'mappin' },
            ]
              .map(
                (s) => `
              <div class="stat-card">
                <div class="stat-icon" style="background:${s.bg};">${svgIcon(s.icon, 22)}</div>
                <div class="stat-value mono">${loading ? '…' : s.val.toLocaleString()}</div>
                <div style="font-size:0.78rem;font-weight:800;margin-top:0.25rem;">${s.labelAm}</div>
                <div style="font-size:0.7rem;color:var(--color-muted);">${s.labelEn}</div>
              </div>
            `
              )
              .join('')}
          </div>
        </div>
      </section>

      <!-- 3. JOURNEY DISCOVERY (SEARCH, FILTER, UPCOMING, ONGOING, COMPLETED) -->
      <section id="journeys" class="section section-parchment">
        <div class="container" style="display:flex;flex-direction:column;gap:2.5rem;">
          <div class="section-header" style="margin-bottom:0;">
            <span class="section-kicker">Explore Spiritual Journeys • መንፈሳዊ ጉዞዎች</span>
            <h2 class="section-title">የጉዞ መርሐ-ግብሮች (Discover &amp; Book Journeys)</h2>
            <p class="section-subtitle">Search upcoming pilgrimages, check seat availability, compare prices, and reserve your spot online.</p>
          </div>

          <!-- Search & Filter Controls -->
          <div style="display:flex;flex-direction:column;gap:1rem;">
            <div class="search-wrap">
              <span class="search-icon">${svgIcon('search', 18)}</span>
              <input id="f-search" class="search-input" type="text" value="${escapeHtml(filters.search)}" placeholder="Search journeys by title, monastery, destination, or purpose..." />
              <div class="search-right">
                <span class="badge badge-soft">${upcoming.length} found</span>
                ${filters.search ? `<button type="button" id="f-clear-search" class="icon-btn">✕</button>` : ''}
              </div>
            </div>

            <div class="filter-panel">
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.75rem;">
                <strong style="font-size:0.88rem;">ጉዞዎችን ያጣሩ (Filter &amp; Sort Journeys)</strong>
                ${
                  hasFilters
                    ? `<button type="button" id="f-reset-all" class="btn btn-sm" style="background:var(--color-accent-light);color:var(--color-accent-hover);">Clear All Filters</button>`
                    : ''
                }
              </div>
              <div class="filter-grid">
                <div>
                  <label class="form-label" for="f-dest">Destination</label>
                  <select id="f-dest" class="form-control">
                    <option value="">All Destinations</option>
                    ${destinations
                      .map((d) => `<option value="${escapeHtml(d.name)}" ${filters.destination === d.name ? 'selected' : ''}>${escapeHtml(d.name)}</option>`)
                      .join('')}
                  </select>
                </div>
                <div>
                  <label class="form-label" for="f-cat">Category</label>
                  <select id="f-cat" class="form-control">
                    <option value="">All Categories</option>
                    ${JOURNEY_CATEGORIES.map(
                      (c) => `<option value="${c.id}" ${filters.category === c.id ? 'selected' : ''}>${escapeHtml(c.titleEn)}</option>`
                    ).join('')}
                  </select>
                </div>
                <div>
                  <label class="form-label" for="f-date">From Date</label>
                  <input id="f-date" type="date" class="form-control" value="${escapeHtml(filters.date)}" />
                </div>
                <div>
                  <label class="form-label" for="f-price">Max Price</label>
                  <select id="f-price" class="form-control">
                    <option value="">Any Price</option>
                    ${['300', '500', '1000', '2500', '5000']
                      .map((p) => `<option value="${p}" ${filters.maxPrice === p ? 'selected' : ''}>Up to ${p} ETB</option>`)
                      .join('')}
                  </select>
                </div>
                <div>
                  <label class="form-label" for="f-sort">Sort By</label>
                  <select id="f-sort" class="form-control">
                    <option value="date_asc" ${filters.sortBy === 'date_asc' ? 'selected' : ''}>Upcoming Date</option>
                    <option value="price_asc" ${filters.sortBy === 'price_asc' ? 'selected' : ''}>Lowest Price</option>
                    <option value="price_desc" ${filters.sortBy === 'price_desc' ? 'selected' : ''}>Highest Price</option>
                  </select>
                </div>
                <div style="display:flex;align-items:flex-end;">
                  <label class="form-control" style="display:flex;align-items:center;gap:0.5rem;cursor:pointer;font-size:0.78rem;font-weight:700;">
                    <input id="f-avail" type="checkbox" ${filters.availableOnly ? 'checked' : ''} />
                    Available Seats Only
                  </label>
                </div>
              </div>
            </div>
          </div>

          <!-- Upcoming Journeys -->
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1.25rem;flex-wrap:wrap;gap:0.5rem;">
              <h3 style="font-size:1.65rem;font-weight:900;">መጪ መንፈሳዊ ጉዞዎች (Upcoming Journeys)</h3>
              <span class="badge badge-soft">${upcoming.length} Journeys</span>
            </div>
            ${
              loading
                ? `<div class="grid-3">${[1, 2, 3].map(() => `<div class="skeleton-card"><div class="skeleton-img"></div><div class="skeleton-body"><div class="skeleton-line"></div><div class="skeleton-line" style="width:65%;"></div></div></div>`).join('')}</div>`
                : error
                ? `<div class="alert alert-error" style="justify-content:space-between;align-items:center;"><span>${escapeHtml(error)}</span><button type="button" id="retry-journeys" class="btn btn-primary btn-sm">Retry</button></div>`
                : upcoming.length === 0
                ? `<div class="empty-box"><p style="font-weight:800;margin-bottom:0.4rem;">${hasFilters ? 'No matching upcoming journeys found' : 'No upcoming journeys scheduled right now'}</p><p style="font-size:0.86rem;color:var(--color-muted);">${hasFilters ? 'Try clearing filters to view all scheduled pilgrimages.' : 'New journeys created by administrators will appear here automatically.'}</p></div>`
                : `<div class="grid-3">${upcoming.map(renderJourneyCardHtml).join('')}</div>`
            }
          </div>

          <!-- Ongoing Journeys -->
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem;">
              <h3 style="font-size:1.45rem;font-weight:900;">በመካሄድ ላይ ያሉ ጉዞዎች (Ongoing Journeys)</h3>
              <span class="badge badge-soft">${ongoing.length} Active Today</span>
            </div>
            ${
              ongoing.length === 0
                ? `<div class="panel-card" style="font-size:0.88rem;color:var(--color-muted);">በዛሬው ዕለት በመካሄድ ላይ ያለ ጉዞ የለም (No journeys currently taking place today).</div>`
                : `<div class="grid-3">${ongoing.map(renderJourneyCardHtml).join('')}</div>`
            }
          </div>

          <!-- Completed Journeys -->
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem;">
              <h3 style="font-size:1.45rem;font-weight:900;">ቀደም ሲል የተጠናቀቁ ጉዞዎች (Completed Journeys)</h3>
              <span class="badge badge-soft">${completed.length} Completed</span>
            </div>
            ${
              completed.length === 0
                ? `<div class="panel-card" style="font-size:0.88rem;color:var(--color-muted);">እስካሁን የተጠናቀቁ ጉዞዎች አልተመዘገቡም (No completed journeys archived yet).</div>`
                : `<div class="grid-3">${completed.map(renderJourneyCardHtml).join('')}</div>`
            }
          </div>
        </div>
      </section>

      <!-- 4. JOURNEY CATEGORIES -->
      <section id="categories" class="section section-white">
        <div class="container">
          <div class="section-header">
            <span class="section-kicker">Journey Categories • የጉዞ ምድቦች</span>
            <h2 class="section-title">በምድብ ጉዞዎችን ያስሱ (Explore by Category)</h2>
          </div>
          <div class="grid-3">
            ${JOURNEY_CATEGORIES.map((cat) => {
              const cnt = allJourneys.filter((j) => j.category === cat.id || j.secondaryCategories.includes(cat.id)).length;
              return `
                <button type="button" class="category-card ${filters.category === cat.id ? 'active' : ''}" data-cat-pick="${cat.id}">
                  <div>
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.85rem;">
                      <span class="badge badge-open" style="background:var(--color-primary);">${escapeHtml(cat.titleEn)}</span>
                      <span class="badge badge-soft mono">${cnt}</span>
                    </div>
                    <h3 style="font-size:1.1rem;font-weight:900;margin-bottom:0.25rem;">${escapeHtml(cat.titleAm)}</h3>
                    <p style="font-size:0.85rem;color:var(--color-muted);margin-bottom:1rem;">${escapeHtml(cat.descriptionAm)}</p>
                  </div>
                  <div style="font-size:0.78rem;font-weight:700;color:var(--color-accent-hover);">Explore Category →</div>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      </section>

      <!-- 5. POPULAR DESTINATIONS -->
      <section id="destinations" class="section section-parchment">
        <div class="container">
          <div class="section-header">
            <span class="section-kicker">Sacred Places • ቅዱሳት መዳረሻዎች</span>
            <h2 class="section-title">ታዋቂ መንፈሳዊ መዳረሻዎች (Popular Destinations)</h2>
          </div>
          ${
            destinations.length === 0
              ? `<div class="empty-box">No destinations published yet.</div>`
              : `<div class="grid-3">${destinations
                  .map(
                    (dest) => `
                  <div class="journey-card">
                    <div class="journey-card-media">
                      <img src="${dest.image}" alt="${escapeHtml(dest.name)}" loading="lazy" />
                      <div class="media-scrim"></div>
                      <div class="media-top-badges">
                        <span></span>
                        <span class="badge badge-soft">${dest.journeyCount} ${dest.journeyCount === 1 ? 'Journey' : 'Journeys'}</span>
                      </div>
                      <div class="media-bottom-info">
                        <div>
                          <div style="font-size:0.75rem;color:#fde68a;">📍 ${escapeHtml(dest.location)}</div>
                          <div style="font-size:1.15rem;font-weight:900;font-family:var(--font-serif);">${escapeHtml(dest.name)}</div>
                        </div>
                      </div>
                    </div>
                    <div class="journey-card-body">
                      <p style="font-size:0.86rem;color:var(--color-body-text);margin-bottom:1.25rem;">${escapeHtml(dest.description)}</p>
                      <div style="margin-top:auto;display:flex;justify-content:space-between;align-items:center;border-top:1px solid var(--color-border-soft);padding-top:0.85rem;">
                        <span class="badge badge-open">${dest.upcomingCount} Upcoming</span>
                        <button type="button" class="btn btn-primary btn-sm" data-dest-pick="${escapeHtml(dest.name)}">View Journeys →</button>
                      </div>
                    </div>
                  </div>
                `
                  )
                  .join('')}</div>`
          }
        </div>
      </section>

      <!-- 6. INTERACTIVE JOURNEY MAP -->
      <section id="map" class="section section-white">
        <div class="container">
          <div class="section-header">
            <span class="section-kicker">Interactive Map • የጉዞ መዳረሻዎች ካርታ</span>
            <h2 class="section-title">መንፈሳዊ መዳረሻዎችን በካርታ ያስሱ (Interactive Journey Map)</h2>
          </div>
          <div class="map-layout">
            <div class="map-canvas-panel">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <span class="badge" style="background:rgba(255,255,255,0.12);color:#fde68a;">Ethiopia Pilgrimage Routes (${destinations.length})</span>
                <div style="display:flex;gap:0.4rem;">
                  <button type="button" id="map-zoom-in" class="btn btn-sm" style="background:rgba(255,255,255,0.12);color:#fff;">+</button>
                  <button type="button" id="map-zoom-out" class="btn btn-sm" style="background:rgba(255,255,255,0.12);color:#fff;">-</button>
                  <button type="button" id="map-zoom-reset" class="btn btn-sm" style="background:rgba(255,255,255,0.12);color:#fff;">Reset</button>
                </div>
              </div>
              <div class="map-svg-box">
                <svg viewBox="0 0 600 460" style="width:100%;max-height:390px;transform:scale(${mapZoom});transition:transform 0.25s;">
                  <path d="M210,32 L262,48 L302,92 L356,120 L404,175 L465,198 L545,235 L490,305 L425,332 L385,372 L322,388 L268,418 L206,408 L155,395 L125,350 L95,305 L78,248 L112,205 L108,150 L145,105 L176,65 Z" fill="#1f3754" stroke="#ba7512" stroke-width="2.5"></path>
                  ${(() => {
                    const hub = projectToSvg(9.03, 38.74);
                    return destinations
                      .map((d) => {
                        const pt = projectToSvg(d.coordinates.lat, d.coordinates.lng);
                        return `<line x1="${hub.x}" y1="${hub.y}" x2="${pt.x}" y2="${pt.y}" stroke="#ba7512" stroke-opacity="0.45" stroke-width="2" stroke-dasharray="5 4" />`;
                      })
                      .join('');
                  })()}
                  ${destinations
                    .map((d) => {
                      const pt = projectToSvg(d.coordinates.lat, d.coordinates.lng);
                      const active = selectedDest?.name === d.name;
                      return `
                      <g data-map-marker="${escapeHtml(d.name)}" style="cursor:pointer;">
                        ${active ? `<circle cx="${pt.x}" cy="${pt.y}" r="18" fill="#ba7512" fill-opacity="0.3" />` : ''}
                        <circle cx="${pt.x}" cy="${pt.y}" r="${active ? 10 : 8}" fill="${active ? '#f59e0b' : '#ba7512'}" stroke="#fff" stroke-width="2.5" />
                        <text x="${pt.x}" y="${pt.y + 3}" text-anchor="middle" fill="#fff" font-size="9" font-weight="900">${d.journeyCount}</text>
                        <text x="${pt.x}" y="${pt.y - 14}" text-anchor="middle" fill="#fde68a" font-size="11" font-weight="700">${escapeHtml(d.name.slice(0, 20))}</text>
                      </g>
                    `;
                    })
                    .join('')}
                </svg>
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:0.45rem;">
                ${destinations
                  .map(
                    (d) => `<button type="button" data-map-marker="${escapeHtml(d.name)}" class="btn btn-sm" style="border-radius:9999px;background:${selectedDest?.name === d.name ? 'var(--color-accent)' : 'rgba(255,255,255,0.12)'};color:#fff;">📍 ${escapeHtml(d.name)}</button>`
                  )
                  .join('')}
              </div>
            </div>

            <div class="map-info-panel">
              ${
                selectedDest
                  ? `
                <div>
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.85rem;">
                    <span class="badge" style="background:var(--color-accent-light);color:var(--color-accent-hover);">${escapeHtml(selectedDest.coordinates.regionEn)}</span>
                    <span class="badge badge-soft mono">${selectedDest.journeyCount} Journeys</span>
                  </div>
                  <img src="${selectedDest.image}" alt="${escapeHtml(selectedDest.name)}" style="width:100%;height:175px;object-fit:cover;border-radius:1rem;margin-bottom:1rem;" />
                  <h3 style="font-size:1.35rem;font-weight:900;margin-bottom:0.25rem;">${escapeHtml(selectedDest.name)}</h3>
                  <p style="font-size:0.86rem;color:var(--color-body-text);margin-bottom:1rem;">${escapeHtml(selectedDest.description)}</p>
                  <div style="display:flex;flex-direction:column;gap:0.5rem;margin-bottom:1.25rem;">
                    ${selectedDest.journeys
                      .slice(0, 3)
                      .map(
                        (j) => `<a href="/journeys/${j.id}" data-link="/journeys/${j.id}" class="panel-card" style="padding:0.75rem 1rem;display:flex;justify-content:space-between;align-items:center;font-size:0.84rem;">
                          <span><strong>${escapeHtml(j.title)}</strong><br/><span style="color:var(--color-muted);font-size:0.75rem;">${escapeHtml(formatJourneyDate(j.journeyDate))} • ${j.price} ETB</span></span>
                          <span>→</span>
                        </a>`
                      )
                      .join('')}
                  </div>
                </div>
                <button type="button" class="btn btn-primary btn-block" data-dest-pick="${escapeHtml(selectedDest.name)}">Filter All Journeys to ${escapeHtml(selectedDest.name)} →</button>
              `
                  : `<div style="margin:auto;text-align:center;color:var(--color-muted);">Select a destination marker on the map.</div>`
              }
            </div>
          </div>
        </div>
      </section>

      <!-- 7. ABOUT + PAYMENT + SPIRITUAL INSPIRATION -->
      <section id="about" class="section section-parchment">
        <div class="container" style="display:flex;flex-direction:column;gap:4rem;">
          <div class="about-split">
            <div class="carousel-frame">
              <div class="carousel-stage">
                ${aboutImages
                  .map(
                    (img, i) => `<img src="${img}" alt="Spiritual Program" class="carousel-slide ${i === carouselIdx ? 'active' : ''}" />`
                  )
                  .join('')}
                <div class="carousel-dots">
                  ${aboutImages
                    .map(
                      (_, i) => `<button type="button" class="carousel-dot ${i === carouselIdx ? 'active' : ''}" data-carousel-dot="${i}" aria-label="Slide ${i + 1}"></button>`
                    )
                    .join('')}
                </div>
              </div>
            </div>

            <div>
              <span class="section-kicker">Program Highlights • የመርሐ-ግብር ዝርዝሮች</span>
              <h2 class="section-title">የመርሐ-ግብር ዝርዝሮች</h2>
              <p style="font-family:var(--font-serif);color:var(--color-body-text);line-height:1.7;margin-bottom:1.5rem;">
                ይህ መርሐ-ግብር ለተማሪዎች የመጨረሻችን ሊሆን ስለሚችል በተቻለ መጠን መልእክቱን ለሁሉም ሰው በማዳረስ ክርስቲያናዊ ግዴታችን እንወጣ።
              </p>

              <div class="grid-2" style="gap:0.75rem;">
                ${[
                  'መዝሙር (በሕብረት & በግል)',
                  'ጥምቀት (ጠበል)',
                  'ምክረ አበው',
                  'ኣጋፔ (የፍቅር መዓድ)',
                  'መሐረነ አብ ጸሎት',
                  'ወጣትነትና ቁርባናዊ ሕይወት',
                ]
                  .map(
                    (item) => `<div class="panel-card" style="padding:0.9rem;display:flex;align-items:center;gap:0.65rem;font-weight:600;font-size:0.9rem;">
                      <span style="width:1.85rem;height:1.85rem;border-radius:9999px;background:rgba(186,117,18,0.18);color:var(--color-accent-hover);display:inline-flex;align-items:center;justify-content:center;font-weight:900;">†</span>
                      <span>${item}</span>
                    </div>`
                  )
                  .join('')}
              </div>

              <div class="payment-dark-card">
                <h3 style="color:#fff;font-size:1.35rem;margin-bottom:1rem;">የትኬት ክፍያ (250 ብር)</h3>
                <div class="payment-row">
                  <span style="color:#cbd5e1;">Telebirr</span>
                  <span class="mono" style="font-weight:800;font-size:1.1rem;color:#fef3c7;">0942027483</span>
                </div>
                <div class="payment-row">
                  <span style="color:#cbd5e1;">CBE (ንግድ ባንክ)</span>
                  <span class="mono" style="font-weight:800;font-size:1.1rem;color:#fef3c7;">1000748442379</span>
                </div>
                <div class="payment-row" style="border-bottom:none;margin-bottom:0.75rem;">
                  <span style="color:#cbd5e1;">የአካውንት ስም</span>
                  <strong style="font-size:1.1rem;">Rahel Brhane</strong>
                </div>
                <a href="${bookCta}" data-link="${bookCta}" class="btn btn-accent btn-block">
                  ${svgIcon('ticket', 16)} አሁን ትኬት ይቁረጡ (Book Ticket Now)
                </a>
              </div>
            </div>
          </div>

          <!-- Spiritual Inspiration Tabs -->
          <div id="inspiration" class="panel-card" style="padding:2rem;">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:1rem;margin-bottom:1.5rem;padding-bottom:1rem;border-bottom:1px solid var(--color-border-soft);">
              <div>
                <span class="section-kicker">Spiritual Nourishment • መንፈሳዊ መመሪያ</span>
                <h2 style="font-size:1.65rem;font-weight:900;margin-top:0.25rem;">መንፈሳዊ መነቃቃት እና ትምህርቶች (Spiritual Inspiration)</h2>
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:0.5rem;">
                ${INSPIRATION_TABS.map(
                  (t, i) => `<button type="button" class="btn btn-sm ${activeInspTab === i ? 'btn-primary' : 'btn-outline'}" data-insp-tab="${i}">${t.label}</button>`
                ).join('')}
              </div>
            </div>
            <div class="grid-3">
              ${INSPIRATION_TABS[activeInspTab].items
                .map(
                  (item) => `<div style="background:var(--color-bg-main);border:1px solid var(--color-border-soft);border-radius:1rem;padding:1.25rem;">
                    <h4 style="font-size:1rem;font-weight:900;margin-bottom:0.6rem;">${item.title}</h4>
                    <p style="font-family:var(--font-serif);font-size:0.88rem;line-height:1.65;margin-bottom:0.65rem;">${item.am}</p>
                    <p style="font-size:0.78rem;color:var(--color-muted);font-style:italic;border-top:1px solid var(--color-border-soft);padding-top:0.55rem;">${item.en}</p>
                  </div>`
                )
                .join('')}
            </div>
          </div>
        </div>
      </section>

      <!-- 8. TESTIMONIALS -->
      <section id="testimonials" class="section section-white">
        <div class="container">
          <div class="section-header">
            <span class="section-kicker">Participant Reflections • የተሳታፊዎች ምስክርነት</span>
            <h2 class="section-title">የምእመናን ተሞክሮና አስተያየት (Testimonials)</h2>
          </div>
          <div class="empty-box" style="max-width:46rem;margin:0 auto;background:var(--color-bg-main);">
            <h3 style="font-size:1.15rem;font-weight:900;margin-bottom:0.5rem;">የተሳታፊዎች ምስክርነት በቅርቡ ይታያል (Verified Testimonials Coming Soon)</h3>
            <p style="font-size:0.88rem;color:var(--color-muted);line-height:1.6;">
              We only display genuine participant feedback retrieved from completed journeys. Verified testimonials will appear here once published from the backend.
            </p>
          </div>
        </div>
      </section>

      <!-- 9. FAQ -->
      <section id="faq" class="section section-parchment">
        <div class="container" style="max-width:54rem;">
          <div class="section-header">
            <span class="section-kicker">FAQ • ተደጋጋሚ ጥያቄዎች</span>
            <h2 class="section-title">ተደጋግመው የሚጠየቁ ጥያቄዎች</h2>
          </div>
          <div style="display:flex;flex-direction:column;gap:0.75rem;">
            ${FAQ_ITEMS.map(
              (item, idx) => `
              <div class="faq-item ${openFaqIdx === idx ? 'open' : ''}">
                <button type="button" class="faq-trigger" data-faq-idx="${idx}" aria-expanded="${openFaqIdx === idx}">
                  <div>
                    <div style="font-family:var(--font-serif);font-weight:800;font-size:0.95rem;color:var(--color-primary);">${item.qAm}</div>
                    <div style="font-size:0.76rem;font-weight:700;color:var(--color-accent-hover);margin-top:0.2rem;">${item.qEn}</div>
                  </div>
                  <span style="font-weight:900;color:var(--color-accent);">${openFaqIdx === idx ? '−' : '+'}</span>
                </button>
                ${
                  openFaqIdx === idx
                    ? `<div class="faq-body"><p style="margin-top:0.75rem;margin-bottom:0.4rem;">${item.aAm}</p><p style="font-size:0.8rem;color:var(--color-muted);">${item.aEn}</p></div>`
                    : ''
                }
              </div>
            `
            ).join('')}
          </div>
        </div>
      </section>

      <!-- 10. CONTACT SECTION -->
      <section id="contact" class="section section-white">
        <div class="container">
          <div class="contact-banner">
            <div class="grid-2" style="align-items:center;gap:2rem;">
              <div>
                <span class="badge" style="background:rgba(186,117,18,0.22);color:#fde68a;margin-bottom:0.85rem;">Contact &amp; Coordination Desk</span>
                <h2 style="color:#fff;font-size:2rem;margin-bottom:0.85rem;">ጥያቄ ወይም እገዛ ይፈልጋሉ? (Need Assistance?)</h2>
                <p style="color:#cbd5e1;font-size:0.92rem;line-height:1.65;margin-bottom:1.5rem;">
                  ከእኛ ጋር መንፈሳዊ ጉዞ በማድረግ የበረከቱ ተሳታፊ ይሁኑ። Contact our coordination desk directly for booking or payment help.
                </p>
                <div class="grid-2" style="gap:0.85rem;">
                  <a href="tel:0996947722" style="background:rgba(255,255,255,0.1);padding:1rem;border-radius:1rem;display:flex;align-items:center;gap:0.75rem;border:1px solid rgba(255,255,255,0.14);">
                    <span style="color:var(--color-accent);">${svgIcon('phone', 20)}</span>
                    <span><small style="display:block;color:#cbd5e1;">Telephone</small><strong class="mono">0996947722</strong></span>
                  </a>
                  <div style="background:rgba(255,255,255,0.1);padding:1rem;border-radius:1rem;display:flex;align-items:center;gap:0.75rem;border:1px solid rgba(255,255,255,0.14);">
                    <span style="color:#fde68a;">${svgIcon('mappin', 20)}</span>
                    <span><small style="display:block;color:#cbd5e1;">Location</small><strong>Addis Ababa, Ethiopia</strong></span>
                  </div>
                </div>
              </div>
              <div style="background:rgba(255,255,255,0.08);padding:1.5rem;border-radius:1rem;border:1px solid rgba(255,255,255,0.14);">
                <h3 style="color:#fde68a;font-size:1rem;margin-bottom:1rem;">Official Payment Accounts (Rahel Brhane)</h3>
                <div class="payment-row"><span>Telebirr</span><strong class="mono">0942027483</strong></div>
                <div class="payment-row" style="border-bottom:none;margin-bottom:1rem;"><span>CBE (ንግድ ባንክ)</span><strong class="mono">1000748442379</strong></div>
                <a href="${bookCta}" data-link="${bookCta}" class="btn btn-accent btn-block">
                  ${authStore.isAuthenticated ? 'Go to Dashboard & Book' : 'Register & Book a Journey'} →
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    `;

    // Bind events
    const searchEl = root.querySelector('#f-search') as HTMLInputElement | null;
    searchEl?.addEventListener('input', () => {
      const pos = searchEl.selectionStart || 0;
      filters.search = searchEl.value;
      render();
      const nextInput = root.querySelector('#f-search') as HTMLInputElement | null;
      if (nextInput) {
        nextInput.focus();
        nextInput.setSelectionRange(pos, pos);
      }
    });

    root.querySelector('#f-clear-search')?.addEventListener('click', () => {
      filters.search = '';
      render();
    });

    root.querySelector('#f-reset-all')?.addEventListener('click', () => {
      filters = { search: '', destination: '', category: '', date: '', maxPrice: '', availableOnly: false, sortBy: 'date_asc' };
      render();
    });

    root.querySelector('#f-dest')?.addEventListener('change', (e) => {
      filters.destination = (e.target as HTMLSelectElement).value;
      render();
    });
    root.querySelector('#f-cat')?.addEventListener('change', (e) => {
      filters.category = (e.target as HTMLSelectElement).value as '' | JourneyCategoryId;
      render();
    });
    root.querySelector('#f-date')?.addEventListener('change', (e) => {
      filters.date = (e.target as HTMLInputElement).value;
      render();
    });
    root.querySelector('#f-price')?.addEventListener('change', (e) => {
      filters.maxPrice = (e.target as HTMLSelectElement).value;
      render();
    });
    root.querySelector('#f-sort')?.addEventListener('change', (e) => {
      filters.sortBy = (e.target as HTMLSelectElement).value as JourneyFilterState['sortBy'];
      render();
    });
    root.querySelector('#f-avail')?.addEventListener('change', (e) => {
      filters.availableOnly = (e.target as HTMLInputElement).checked;
      render();
    });

    root.querySelector('#retry-journeys')?.addEventListener('click', load);

    root.querySelectorAll<HTMLElement>('[data-cat-pick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cat = btn.dataset.catPick as JourneyCategoryId;
        filters.category = filters.category === cat ? '' : cat;
        render();
        document.getElementById('journeys')?.scrollIntoView({ behavior: 'smooth' });
      });
    });

    root.querySelectorAll<HTMLElement>('[data-dest-pick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        filters.destination = btn.dataset.destPick || '';
        render();
        document.getElementById('journeys')?.scrollIntoView({ behavior: 'smooth' });
      });
    });

    root.querySelectorAll<HTMLElement>('[data-map-marker]').forEach((el) => {
      el.addEventListener('click', () => {
        selectedDestName = el.dataset.mapMarker || '';
        render();
      });
    });

    root.querySelector('#map-zoom-in')?.addEventListener('click', () => {
      mapZoom = Math.min(1.6, Number((mapZoom + 0.15).toFixed(2)));
      render();
    });
    root.querySelector('#map-zoom-out')?.addEventListener('click', () => {
      mapZoom = Math.max(0.85, Number((mapZoom - 0.15).toFixed(2)));
      render();
    });
    root.querySelector('#map-zoom-reset')?.addEventListener('click', () => {
      mapZoom = 1;
      render();
    });

    root.querySelectorAll<HTMLElement>('[data-gallery-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const found = allJourneys.find((j) => j.id === btn.dataset.galleryId);
        if (found) openGalleryModal(found);
      });
    });

    root.querySelectorAll<HTMLElement>('[data-carousel-dot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        carouselIdx = Number(btn.dataset.carouselDot || 0);
        render();
      });
    });

    root.querySelectorAll<HTMLElement>('[data-insp-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeInspTab = Number(btn.dataset.inspTab || 0);
        render();
      });
    });

    root.querySelectorAll<HTMLElement>('[data-faq-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.faqIdx);
        openFaqIdx = openFaqIdx === idx ? null : idx;
        render();
      });
    });

    root.querySelectorAll<HTMLAnchorElement>('[data-link]').forEach((a) => {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        const target = a.dataset.link;
        if (target) onNavigate(target);
      });
    });
  };

  const load = async () => {
    loading = true;
    error = '';
    render();
    try {
      const data = await journeyApi.getActive();
      const merged = mergeWithJourneyStore(Array.isArray(data) ? data : []);
      allJourneys = enrichJourneys(merged);
      destinations = buildDestinations(allJourneys);
      if (destinations.length > 0 && !selectedDestName) {
        selectedDestName = destinations[0].name;
      }
    } catch {
      allJourneys = enrichJourneys(mergeWithJourneyStore([]));
      destinations = buildDestinations(allJourneys);
      if (destinations.length > 0 && !selectedDestName) {
        selectedDestName = destinations[0].name;
      }
    } finally {
      loading = false;
      render();
    }
  };

  load();

  const timer = window.setInterval(() => {
    if (!document.body.contains(root)) {
      window.clearInterval(timer);
      return;
    }
    carouselIdx = (carouselIdx + 1) % aboutImages.length;
    root.querySelectorAll<HTMLImageElement>('.carousel-slide').forEach((img, i) => {
      img.classList.toggle('active', i === carouselIdx);
    });
    root.querySelectorAll<HTMLButtonElement>('.carousel-dot').forEach((dot, i) => {
      dot.classList.toggle('active', i === carouselIdx);
    });
  }, 4000);

  return root;
}
