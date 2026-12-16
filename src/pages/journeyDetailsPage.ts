import { journeyApi } from '../api/client';
import type { EnrichedJourney } from '../types/models';
import { authStore } from '../utils/authStore';
import { svgIcon } from '../utils/icons';
import { enrichJourneys, escapeHtml, formatJourneyDate, getCategoryMeta } from '../utils/journeyHelpers';
import { mergeWithJourneyStore } from '../utils/journeyStore';

export function renderJourneyDetailsPage(journeyId: string, onNavigate: (path: string) => void): HTMLElement {
  const root = document.createElement('div');
  root.className = 'section section-parchment';

  let journey: EnrichedJourney | null = null;
  let loading = true;
  let error = '';
  let selectedImageIdx = 0;

  const render = () => {
    if (loading) {
      root.innerHTML = `<div class="spinner-wrap"><div class="spinner"></div></div>`;
      return;
    }

    if (error) {
      root.innerHTML = `
        <div class="container" style="max-width:32rem;">
          <div class="panel-card" style="text-align:center;padding:2.5rem;">
            <div class="alert alert-error" style="justify-content:center;margin-bottom:1.25rem;">${escapeHtml(error)}</div>
            <a href="/" data-link="/" class="btn btn-primary btn-sm">← Back to Home</a>
          </div>
        </div>
      `;
      bindLinks();
      return;
    }

    if (!journey) {
      root.innerHTML = `
        <div class="container" style="max-width:32rem;">
          <div class="panel-card" style="text-align:center;padding:2.5rem;">
            <h2 style="font-size:1.5rem;margin-bottom:0.5rem;">Journey Not Found</h2>
            <p style="font-size:0.9rem;color:var(--color-muted);margin-bottom:1.5rem;">
              The requested spiritual journey could not be found or is no longer active.
            </p>
            <a href="/" data-link="/" class="btn btn-accent btn-sm">Browse Active Journeys</a>
          </div>
        </div>
      `;
      bindLinks();
      return;
    }

    const cat = getCategoryMeta(journey.category);
    const isSoldOut = journey.availableCapacity <= 0;
    const isCompleted = journey.lifecycle === 'COMPLETED';
    const registerUrl = authStore.isAuthenticated
      ? `/dashboard?book=true&journeyId=${journey.id}`
      : `/register?journeyId=${journey.id}`;

    root.innerHTML = `
      <div class="container" style="display:flex;flex-direction:column;gap:1.75rem;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.75rem;">
          <a href="/" data-link="/" style="font-weight:700;font-size:0.88rem;color:var(--color-primary);display:inline-flex;align-items:center;gap:0.4rem;">
            ${svgIcon('arrow-left', 16)} ወደ ጉዞዎች ተመለስ (Back to All Journeys)
          </a>
          <span class="badge badge-soft">${escapeHtml(cat.titleAm)} • ${escapeHtml(cat.titleEn)}</span>
        </div>

        <div class="details-grid">
          <!-- Left Column -->
          <div style="display:flex;flex-direction:column;gap:1.5rem;">
            <div class="panel-card" style="padding:1rem;">
              <div style="position:relative;height:360px;border-radius:1rem;overflow:hidden;background:var(--color-primary);">
                <img src="${journey.galleryImages[selectedImageIdx] || journey.coverImage}" alt="${escapeHtml(journey.title)}" style="width:100%;height:100%;object-fit:cover;" />
                <div class="media-scrim"></div>
                <div style="position:absolute;bottom:1rem;left:1.25rem;right:1.25rem;color:#fff;">
                  <div style="font-size:0.74rem;font-weight:700;color:#fde68a;text-transform:uppercase;">${escapeHtml(journey.coordinates.regionEn)}</div>
                  <h1 style="color:#fff;font-size:clamp(1.4rem,3vw,2.15rem);margin-top:0.2rem;">${escapeHtml(journey.title)}</h1>
                </div>
              </div>
              <div style="display:flex;gap:0.65rem;margin-top:0.75rem;overflow-x:auto;">
                ${journey.galleryImages
                  .map(
                    (img, i) => `<button type="button" data-gal-thumb="${i}" style="padding:0;border:2px solid ${i === selectedImageIdx ? 'var(--color-accent)' : 'transparent'};border-radius:0.65rem;overflow:hidden;width:5.5rem;height:3.75rem;flex-shrink:0;opacity:${i === selectedImageIdx ? '1' : '0.7'};">
                      <img src="${img}" alt="" style="width:100%;height:100%;object-fit:cover;" />
                    </button>`
                  )
                  .join('')}
              </div>
            </div>

            <div class="panel-card">
              <span class="section-kicker">Journey Overview • የጉዞው ዝርዝር</span>
              <h2 style="font-size:1.5rem;margin:0.35rem 0 1rem;">ስለ ጉዞው እና መዳረሻው (About This Pilgrimage)</h2>
              <p style="font-family:var(--font-serif);line-height:1.75;color:var(--color-body-text);margin-bottom:1.25rem;">
                ${escapeHtml(journey.description)}
              </p>
              <div class="grid-2" style="background:var(--color-bg-main);border:1px solid var(--color-border-soft);border-radius:1rem;padding:1rem;font-size:0.86rem;">
                <div>
                  <div style="font-size:0.72rem;font-weight:700;color:var(--color-muted);text-transform:uppercase;">Spiritual Purpose</div>
                  <strong>${escapeHtml(journey.spiritualPurpose)}</strong>
                </div>
                <div>
                  <div style="font-size:0.72rem;font-weight:700;color:var(--color-muted);text-transform:uppercase;">Destination</div>
                  <strong>${escapeHtml(journey.destination)} (${escapeHtml(journey.coordinates.regionEn)})</strong>
                </div>
              </div>
            </div>

            <div class="panel-card">
              <h2 style="font-size:1.45rem;margin-bottom:1rem;">የጉዞ መርሐ-ግብር (Journey Itinerary)</h2>
              <div style="display:flex;flex-direction:column;gap:0.75rem;">
                ${[
                  { t: journey.departureTime, am: `መነሻ ከ ${journey.departureLocation}`, en: `Gathering & Departure from ${journey.departureLocation}` },
                  { t: 'Arrival', am: `መድረሻ — ${journey.destination}`, en: `Arrival at ${journey.destination} & Opening Prayer` },
                  { t: 'Program', am: journey.spiritualPurpose || 'መንፈሳዊ መርሐ-ግብር', en: 'Sacred Worship, Teachings & Pilgrimage Visit' },
                  { t: 'Return', am: `መልስ ወደ ${journey.departureLocation}`, en: `Closing Blessing & Return to ${journey.departureLocation}` },
                ]
                  .map(
                    (s) => `<div style="display:flex;gap:0.9rem;align-items:flex-start;padding:0.85rem;background:var(--color-bg-main);border:1px solid var(--color-border-soft);border-radius:0.9rem;">
                      <span class="mono" style="background:var(--color-primary);color:#fde68a;padding:0.35rem 0.65rem;border-radius:0.55rem;font-size:0.74rem;font-weight:700;flex-shrink:0;">${escapeHtml(s.t)}</span>
                      <div><strong style="font-size:0.88rem;">${escapeHtml(s.am)}</strong><div style="font-size:0.78rem;color:var(--color-muted);">${escapeHtml(s.en)}</div></div>
                    </div>`
                  )
                  .join('')}
              </div>
            </div>

            <div class="grid-2">
              <div class="panel-card">
                <h3 style="font-size:1.2rem;margin-bottom:0.85rem;">Spiritual Activities</h3>
                <ul style="padding-left:1.1rem;margin:0;display:flex;flex-direction:column;gap:0.5rem;font-size:0.86rem;color:var(--color-body-text);">
                  <li>መዝሙር በሕብረት እና በግል (Group &amp; Personal Mezmur)</li>
                  <li>ጸሎት እና መሐረነ አብ (Communal Prayer)</li>
                  <li>ምክረ አበው (Spiritual Teachings)</li>
                  <li>ጠበል እና የገዳም ጉብኝት (Holy Water &amp; Sacred Visit)</li>
                  <li>ኣጋፔ — የፍቅር መዓድ (Christian Fellowship)</li>
                </ul>
              </div>
              <div class="panel-card" style="display:flex;flex-direction:column;gap:1rem;">
                <div>
                  <h3 style="font-size:1.15rem;margin-bottom:0.4rem;">Transportation Details</h3>
                  <p style="font-size:0.85rem;color:var(--color-body-text);line-height:1.6;">
                    Group bus departure from <strong>${escapeHtml(journey.departureLocation)}</strong> at <strong>${escapeHtml(journey.departureTime)}</strong> with round-trip return.
                  </p>
                </div>
                <div style="border-top:1px solid var(--color-border-soft);padding-top:0.85rem;">
                  <h3 style="font-size:1.15rem;margin-bottom:0.4rem;">Accommodation Information</h3>
                  <p style="font-size:0.85rem;color:var(--color-body-text);line-height:1.6;">
                    Single-day pilgrimage coordination. For overnight arrangements, call <a href="tel:0996947722" class="mono" style="color:var(--color-accent-hover);font-weight:700;">0996947722</a>.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <!-- Right Sticky Column -->
          <aside style="display:flex;flex-direction:column;gap:1.25rem;">
            <div class="panel-card" style="border:2px solid rgba(186,117,18,0.35);box-shadow:var(--shadow-xl);">
              <div style="display:flex;justify-content:space-between;align-items:baseline;padding-bottom:1rem;border-bottom:1px solid var(--color-border-soft);margin-bottom:1rem;">
                <div>
                  <small style="color:var(--color-muted);font-weight:700;text-transform:uppercase;">Ticket Price</small>
                  <div class="mono" style="font-size:1.85rem;font-weight:900;color:var(--color-primary);">${journey.price.toLocaleString()} ብር</div>
                </div>
                <span class="badge ${isCompleted ? 'badge-completed' : isSoldOut ? 'badge-soldout' : 'badge-open'}">
                  ${isCompleted ? 'Completed' : isSoldOut ? 'Sold Out' : 'Open'}
                </span>
              </div>

              <div style="display:flex;flex-direction:column;gap:0.7rem;font-size:0.85rem;margin-bottom:1.35rem;">
                <div class="meta-row"><span style="color:var(--color-muted);">Departure Date</span><strong>${escapeHtml(formatJourneyDate(journey.journeyDate))}</strong></div>
                <div class="meta-row"><span style="color:var(--color-muted);">Return Date</span><strong>${escapeHtml(formatJourneyDate(journey.journeyDate))}</strong></div>
                <div class="meta-row"><span style="color:var(--color-muted);">Departure Time</span><strong>${escapeHtml(journey.departureTime)}</strong></div>
                <div class="meta-row"><span style="color:var(--color-muted);">Departure Location</span><strong>${escapeHtml(journey.departureLocation)}</strong></div>
                <div class="meta-row"><span style="color:var(--color-muted);">Available Seats</span><strong class="mono">${journey.availableCapacity} / ${journey.totalCapacity}</strong></div>
              </div>

              ${
                !isCompleted && !isSoldOut
                  ? `<a href="${registerUrl}" data-link="${registerUrl}" class="btn btn-accent btn-block">${svgIcon('ticket', 16)} አሁን ይመዝገቡ (Register Now)</a>`
                  : `<button type="button" class="btn btn-block" disabled style="background:#e2e8f0;color:#64748b;">${isCompleted ? 'Journey Completed' : 'Sold Out'}</button>`
              }
            </div>

            <div class="payment-dark-card" style="margin-top:0;">
              <h3 style="color:#fde68a;font-size:1rem;margin-bottom:0.6rem;">የክፍያ መመሪያ (Payment Instructions)</h3>
              <p style="font-size:0.78rem;color:#cbd5e1;margin-bottom:0.85rem;line-height:1.5;">
                Transfer ${journey.price.toLocaleString()} ETB per passenger to Rahel Brhane and upload your screenshot after booking:
              </p>
              <div style="background:rgba(255,255,255,0.1);padding:0.75rem 0.9rem;border-radius:0.75rem;display:flex;justify-content:space-between;align-items:center;margin-bottom:0.5rem;">
                <div><small style="display:block;color:#cbd5e1;">Telebirr</small><strong class="mono" style="color:#fde68a;">0942027483</strong></div>
                <button type="button" class="btn btn-sm" data-copy="0942027483" style="background:rgba(255,255,255,0.12);color:#fff;">Copy</button>
              </div>
              <div style="background:rgba(255,255,255,0.1);padding:0.75rem 0.9rem;border-radius:0.75rem;display:flex;justify-content:space-between;align-items:center;">
                <div><small style="display:block;color:#cbd5e1;">CBE (ንግድ ባንክ)</small><strong class="mono" style="color:#fde68a;">1000748442379</strong></div>
                <button type="button" class="btn btn-sm" data-copy="1000748442379" style="background:rgba(255,255,255,0.12);color:#fff;">Copy</button>
              </div>
            </div>
          </aside>
        </div>
      </div>
    `;

    bindLinks();
    root.querySelectorAll<HTMLElement>('[data-gal-thumb]').forEach((b) => {
      b.addEventListener('click', () => {
        selectedImageIdx = Number(b.dataset.galThumb || 0);
        render();
      });
    });
    root.querySelectorAll<HTMLButtonElement>('[data-copy]').forEach((b) => {
      b.addEventListener('click', () => {
        const val = b.dataset.copy || '';
        navigator.clipboard.writeText(val);
        b.textContent = 'Copied ✓';
        setTimeout(() => (b.textContent = 'Copy'), 2000);
      });
    });
  };

  const bindLinks = () => {
    root.querySelectorAll<HTMLAnchorElement>('[data-link]').forEach((a) => {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        const target = a.dataset.link;
        if (target) onNavigate(target);
      });
    });
  };

  render();
  journeyApi
    .getActive()
    .then((list) => {
      const enriched = enrichJourneys(mergeWithJourneyStore(Array.isArray(list) ? list : []));
      journey = enriched.find((j) => j.id === journeyId) || null;
    })
    .catch(() => {
      const enriched = enrichJourneys(mergeWithJourneyStore([]));
      journey = enriched.find((j) => j.id === journeyId) || null;
    })
    .finally(() => {
      loading = false;
      render();
    });

  return root;
}
