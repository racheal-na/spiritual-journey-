import { bookingApi, journeyApi, paymentApi } from '../api/client';
import type { Booking, Journey, Passenger } from '../types/models';
import { authStore } from '../utils/authStore';
import { svgIcon } from '../utils/icons';
import { escapeHtml, formatJourneyDate } from '../utils/journeyHelpers';
import { mergeWithJourneyStore } from '../utils/journeyStore';
import { renderQrSvg } from '../utils/qrSvg';

export function renderDashboardPage(onNavigate: (path: string) => void): HTMLElement {
  const root = document.createElement('div');
  root.className = 'section section-parchment';

  const params = new URLSearchParams(window.location.search);
  const requestedJourneyId = params.get('journeyId');

  let bookings: Booking[] = [];
  let journeys: Journey[] = [];
  let selectedJourney: Journey | null = null;
  let showBookingForm = params.get('book') === 'true' || Boolean(requestedJourneyId);
  let passengers: Passenger[] = [{ fullName: authStore.user?.name || '', phone: '', email: '' }];
  let loading = true;
  let bookingLoading = false;
  let error = '';
  let successMsg = '';

  const render = () => {
    if (loading) {
      root.innerHTML = `<div class="spinner-wrap"><div class="spinner"></div></div>`;
      return;
    }

    const unitPrice = selectedJourney?.price || 250;
    const totalPrice = unitPrice * passengers.length;

    root.innerHTML = `
      <div class="container" style="max-width:64rem;display:flex;flex-direction:column;gap:1.75rem;">
        <!-- Header -->
        <div class="contact-banner" style="padding:2rem;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:1rem;">
            <div>
              <span class="badge" style="background:rgba(186,117,18,0.22);color:#fde68a;margin-bottom:0.5rem;">User Dashboard</span>
              <h1 style="color:#fff;font-size:1.75rem;">እንኳን ደህና መጡ፣ ${escapeHtml(authStore.user?.name || 'መንገደኛ')}!</h1>
              <p style="color:#cbd5e1;font-size:0.86rem;margin-top:0.25rem;">
                የመንፈሳዊ ጉዞ ትኬትዎን ያስይዙ፣ ክፍያዎን ይፈጽሙ እና የትኬት ቁጥርዎን ይቀበሉ።
              </p>
            </div>
            <div style="display:flex;gap:0.65rem;flex-wrap:wrap;">
              ${
                authStore.isAdmin
                  ? `<a href="/admin" data-link="/admin" class="btn btn-accent btn-sm">Admin Dashboard</a>`
                  : ''
              }
              <button type="button" id="toggle-book-btn" class="btn btn-accent">
                ${svgIcon('ticket', 16)} ${showBookingForm ? 'ቅጹን ዝጋ (Close)' : 'አዲስ ትኬት ይቁረጡ (Book)'}
              </button>
            </div>
          </div>
        </div>

        ${successMsg ? `<div class="alert alert-success">${escapeHtml(successMsg)}</div>` : ''}
        ${error ? `<div class="alert alert-error">${escapeHtml(error)}</div>` : ''}

        <!-- 3-Step Guide -->
        <div class="panel-card">
          <span class="section-kicker">የአሰራር ቅደም ተከተል • 3 Easy Steps</span>
          <h2 style="font-size:1.35rem;margin:0.35rem 0 1.25rem;">ትኬት ለመቀበል የሚያልፏቸው 3 ቀላል ደረጃዎች</h2>
          <div class="grid-3">
            <div style="background:var(--color-amber-bg);border:1px solid var(--color-amber-border);border-radius:1rem;padding:1.15rem;">
              <strong style="display:block;margin-bottom:0.35rem;">1. ደረጃ 1፡ ክፍያ ይፈጽሙ (Pay First)</strong>
              <p style="font-size:0.8rem;color:var(--color-body-text);margin-bottom:0.75rem;">በቴሌብር ወይም በንግድ ባንክ ትኬቱን ይክፈሉ (Rahel Brhane):</p>
              <div style="background:#fff;padding:0.65rem;border-radius:0.65rem;font-size:0.78rem;display:flex;flex-direction:column;gap:0.45rem;">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <span>Telebirr: <strong class="mono">0942027483</strong></span>
                  <button type="button" class="btn btn-sm" data-copy="0942027483" style="padding:0.2rem 0.5rem;">Copy</button>
                </div>
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <span>CBE: <strong class="mono">1000748442379</strong></span>
                  <button type="button" class="btn btn-sm" data-copy="1000748442379" style="padding:0.2rem 0.5rem;">Copy</button>
                </div>
              </div>
            </div>
            <div style="background:var(--color-blue-bg);border:1px solid var(--color-blue-border);border-radius:1rem;padding:1.15rem;">
              <strong style="display:block;margin-bottom:0.35rem;">2. ደረጃ 2፡ ስክሪንሾት ይላኩ (Upload Proof)</strong>
              <p style="font-size:0.8rem;color:var(--color-body-text);line-height:1.55;">
                ቦታ ከያዙ በኋላ «Submit Payment» የሚለውን በመጫን የከፈሉበትን ስክሪንሾት ይላኩ።
              </p>
            </div>
            <div style="background:var(--color-emerald-bg);border:1px solid var(--color-emerald-border);border-radius:1rem;padding:1.15rem;">
              <strong style="display:block;margin-bottom:0.35rem;">3. ደረጃ 3፡ የትኬት QR ኮድ ይቀበሉ</strong>
              <p style="font-size:0.8rem;color:var(--color-body-text);line-height:1.55;">
                አድሚኑ ክፍያዎን ሲያረጋግጥ የትኬት ቁጥርና QR ኮድ በዳሽቦርድዎ ላይ ወዲያውኑ ይገለጻል።
              </p>
            </div>
          </div>
        </div>

        <!-- Booking Form -->
        ${
          showBookingForm && selectedJourney
            ? `
          <div class="panel-card" style="border:2px solid var(--color-accent);">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem;padding-bottom:0.75rem;border-bottom:1px solid var(--color-border-soft);">
              <div>
                <h2 style="font-size:1.35rem;">አዲስ ትኬት ይቁረጡ (Book Ticket)</h2>
                <p style="font-size:0.84rem;color:var(--color-muted);">${escapeHtml(selectedJourney.title)} — ${unitPrice} ብር / person</p>
              </div>
              <button type="button" id="close-book-btn" class="icon-btn">✕</button>
            </div>

            ${
              journeys.length > 1
                ? `
              <div style="margin-bottom:1rem;">
                <label class="form-label" for="dash-journey-select">ጉዞ ይምረጡ (Select Spiritual Journey)</label>
                <select id="dash-journey-select" class="form-control">
                  ${journeys
                    .map(
                      (j) => `<option value="${j.id}" ${j.id === selectedJourney?.id ? 'selected' : ''}>${escapeHtml(j.title)} — ${escapeHtml(j.destination)} (${j.price} ETB, ${j.availableCapacity} seats left)</option>`
                    )
                    .join('')}
                </select>
              </div>
            `
                : ''
            }

            <form id="dash-booking-form" style="display:flex;flex-direction:column;gap:1rem;">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <strong style="font-size:0.88rem;">የተሳፋሪዎች ዝርዝር (Passengers)</strong>
                <button type="button" id="add-passenger-btn" class="btn btn-sm" style="background:var(--color-amber-bg);color:var(--color-accent-hover);border:1px solid var(--color-amber-border);">+ ተሳፋሪ ጨምር</button>
              </div>

              ${passengers
                .map(
                  (p, idx) => `
                <div style="background:var(--color-bg-main);border:1px solid var(--color-border-soft);border-radius:0.9rem;padding:1rem;">
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.65rem;">
                    <span class="badge" style="background:var(--color-accent-light);color:var(--color-accent-hover);">ተሳፋሪ ${idx + 1}</span>
                    ${passengers.length > 1 ? `<button type="button" class="icon-btn" data-rem-pass="${idx}" style="color:var(--color-red);">Remove</button>` : ''}
                  </div>
                  <div class="grid-2" style="gap:0.75rem;">
                    <div>
                      <label class="form-label">ሙሉ ስም (Full Name) *</label>
                      <input type="text" required class="form-control" data-p-idx="${idx}" data-p-field="fullName" value="${escapeHtml(p.fullName)}" placeholder="Passenger full name" />
                    </div>
                    <div>
                      <label class="form-label">ስልክ ቁጥር (Phone) *</label>
                      <input type="tel" required class="form-control" data-p-idx="${idx}" data-p-field="phone" value="${escapeHtml(p.phone)}" placeholder="09xxxxxxxx" />
                    </div>
                  </div>
                </div>
              `
                )
                .join('')}

              <div style="background:var(--color-amber-bg);border:1px solid var(--color-amber-border);border-radius:0.9rem;padding:1rem;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:1rem;">
                <div>
                  <div style="font-size:0.76rem;color:var(--color-accent-hover);">ድምር (${passengers.length} × ${unitPrice} ብር)</div>
                  <div class="mono" style="font-size:1.5rem;font-weight:900;">${totalPrice.toLocaleString()} ብር (ETB)</div>
                </div>
                <button type="submit" class="btn btn-primary" ${bookingLoading ? 'disabled' : ''}>
                  ${bookingLoading ? 'Booking...' : 'ቦታ ይያዙና ስክሪንሾት ይላኩ (Proceed to Step 2) →'}
                </button>
              </div>
            </form>
          </div>
        `
            : ''
        }

        <!-- Bookings List -->
        <div style="display:flex;flex-direction:column;gap:1rem;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <h2 style="font-size:1.35rem;">የእኔ ትኬቶችና የተያዙ ቦታዎች (My Bookings &amp; Tickets)</h2>
            <span class="badge badge-soft">${bookings.length} ተመዝግቧል</span>
          </div>

          ${
            bookings.length === 0
              ? `<div class="empty-box"><p style="font-weight:800;margin-bottom:0.5rem;">እስካሁን ምንም ትኬት አላስያዙም</p><button type="button" id="empty-book-btn" class="btn btn-accent btn-sm">+ አሁን ትኬት ያስይዙ</button></div>`
              : bookings
                  .map((b) => {
                    const isConfirmed = b.status === 'CONFIRMED';
                    const isPending = b.status === 'PENDING';
                    const isReview = b.status === 'PAYMENT_SUBMITTED';
                    const isRejected = b.status === 'REJECTED';
                    const bannerStyle = isConfirmed
                      ? 'background:var(--color-emerald-bg);color:#065f46;'
                      : isReview
                      ? 'background:var(--color-blue-bg);color:#1e40af;'
                      : isRejected
                      ? 'background:var(--color-red-bg);color:#991b1b;'
                      : 'background:var(--color-amber-bg);color:#92400e;';

                    return `
                    <div class="panel-card" style="padding:0;overflow:hidden;">
                      <div style="${bannerStyle}padding:0.75rem 1.25rem;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.5rem;font-size:0.78rem;font-weight:800;">
                        <span>
                          ${
                            isConfirmed
                              ? 'ትኬቱ ተረጋግጧል (Confirmed & Ticket Issued)'
                              : isReview
                              ? 'የክፍያ ስክሪንሾት ተልኳል — በአድሚን በመረጋገጥ ላይ (Pending Admin Approval)'
                              : isRejected
                              ? 'ክፍያው ውድቅ ተደርጓል (Payment Rejected)'
                              : 'ክፍያ በመጠባበቅ ላይ — እባክዎ ስክሪንሾት ይላኩ (Payment Proof Needed)'
                          }
                        </span>
                        <span class="mono">#${escapeHtml(b.bookingNumber)}</span>
                      </div>

                      <div style="padding:1.25rem;">
                        <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:1rem;">
                          <div>
                            <h3 style="font-size:1.2rem;margin-bottom:0.35rem;">${escapeHtml(b.journey?.title || 'መንፈሳዊ ጉዞ')}</h3>
                            <p style="font-size:0.8rem;color:var(--color-muted);">
                              📍 ${escapeHtml(b.journey?.destination || '')} • 📅 ${escapeHtml(formatJourneyDate(b.journey?.journeyDate || ''))} • <strong>${b.numberOfTickets} Ticket(s) — ${b.totalAmount} ብር</strong>
                            </p>
                          </div>
                          ${
                            isPending || isRejected
                              ? `<a href="/submit-payment/${b.id}" data-link="/submit-payment/${b.id}" class="btn ${isRejected ? 'btn-primary' : 'btn-accent'} btn-sm">${isRejected ? 'Re-upload Payment' : 'Submit Payment'}</a>`
                              : ''
                          }
                        </div>

                        ${
                          isConfirmed && b.tickets && b.tickets.length > 0
                            ? `
                          <div style="margin-top:1rem;padding:1rem;border-radius:1rem;background:var(--color-emerald-bg);border:1px solid var(--color-emerald-border);">
                            <strong style="font-size:0.84rem;color:#065f46;display:block;margin-bottom:0.75rem;">Official Ticket Codes &amp; QR Codes:</strong>
                            <div class="grid-2" style="gap:0.75rem;">
                              ${b.tickets
                                .map(
                                  (t, idx) => `
                                <div style="background:#fff;border:1px solid var(--color-emerald-border);border-radius:0.85rem;padding:0.85rem;display:flex;align-items:center;justify-content:space-between;gap:0.75rem;">
                                  <div>${renderQrSvg(t.qrCodeData || t.ticketCode, 84)}</div>
                                  <div style="flex:1;">
                                    <small style="color:var(--color-muted);display:block;">Passenger ${idx + 1}</small>
                                    <span class="mono" style="font-size:1.5rem;font-weight:900;">${escapeHtml(t.ticketCode)}</span>
                                  </div>
                                  <button type="button" class="btn btn-outline btn-sm" data-copy="${escapeHtml(t.ticketCode)}">Copy</button>
                                </div>
                              `
                                )
                                .join('')}
                            </div>
                          </div>
                        `
                            : ''
                        }

                        <div style="margin-top:1rem;padding-top:0.85rem;border-top:1px solid var(--color-border-soft);display:flex;flex-wrap:wrap;gap:0.5rem;">
                          ${b.passengers
                            .map(
                              (p) => `<span class="badge badge-soft">${escapeHtml(p.fullName)} (${escapeHtml(p.phone)})</span>`
                            )
                            .join('')}
                        </div>
                      </div>
                    </div>
                  `;
                  })
                  .join('')
          }
        </div>
      </div>
    `;

    root.querySelector('#toggle-book-btn')?.addEventListener('click', () => {
      showBookingForm = !showBookingForm;
      render();
    });
    root.querySelector('#close-book-btn')?.addEventListener('click', () => {
      showBookingForm = false;
      render();
    });
    root.querySelector('#empty-book-btn')?.addEventListener('click', () => {
      showBookingForm = true;
      render();
    });

    root.querySelector('#dash-journey-select')?.addEventListener('change', (e) => {
      const id = (e.target as HTMLSelectElement).value;
      selectedJourney = journeys.find((j) => j.id === id) || selectedJourney;
      render();
    });

    root.querySelector('#add-passenger-btn')?.addEventListener('click', () => {
      passengers.push({ fullName: '', phone: '', email: '' });
      render();
    });

    root.querySelectorAll<HTMLElement>('[data-rem-pass]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.remPass);
        passengers = passengers.filter((_, i) => i !== idx);
        render();
      });
    });

    root.querySelectorAll<HTMLInputElement>('[data-p-idx]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const idx = Number(inp.dataset.pIdx);
        const field = inp.dataset.pField as keyof Passenger;
        passengers[idx] = { ...passengers[idx], [field]: inp.value };
      });
    });

    root.querySelector('#dash-booking-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!selectedJourney) return;
      if (selectedJourney.isStoreOnly) {
        error = 'This destination is currently a store preview. Please ask an Admin to click "Publish to DB" or choose a live database journey.';
        render();
        return;
      }
      for (let i = 0; i < passengers.length; i++) {
        if (!passengers[i].fullName.trim() || !passengers[i].phone.trim()) {
          error = `Please fill name and phone for passenger ${i + 1}`;
          render();
          return;
        }
      }
      bookingLoading = true;
      error = '';
      render();
      try {
        const created = await bookingApi.create(selectedJourney.id, passengers);
        successMsg = 'Booking created! Redirecting to payment upload...';
        onNavigate(`/submit-payment/${created.id}`);
      } catch (err) {
        error = err instanceof Error ? err.message : 'Booking failed';
        bookingLoading = false;
        render();
      }
    });

    root.querySelectorAll<HTMLButtonElement>('[data-copy]').forEach((b) => {
      b.addEventListener('click', () => {
        navigator.clipboard.writeText(b.dataset.copy || '');
        const prev = b.textContent;
        b.textContent = 'Copied ✓';
        setTimeout(() => (b.textContent = prev), 2000);
      });
    });

    root.querySelectorAll<HTMLAnchorElement>('[data-link]').forEach((a) => {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        if (a.dataset.link) onNavigate(a.dataset.link);
      });
    });
  };

  render();
  Promise.all([
    bookingApi.getMyBookings().then((b) => { bookings = b; }).catch(() => {}),
    journeyApi.getActive().then((list) => {
      const merged = mergeWithJourneyStore(Array.isArray(list) ? list : []);
      journeys = merged;
      const match = requestedJourneyId ? merged.find((j) => j.id === requestedJourneyId) : undefined;
      selectedJourney = match || merged.find((j) => !j.isStoreOnly) || merged[0] || null;
    }).catch(() => {
      const fallback = mergeWithJourneyStore([]);
      journeys = fallback;
      selectedJourney = fallback[0] || null;
    }),
  ]).finally(() => {
    loading = false;
    render();
  });

  return root;
}

export function renderSubmitPaymentPage(bookingId: string, onNavigate: (path: string) => void): HTMLElement {
  const root = document.createElement('div');
  root.className = 'section section-parchment';

  let method = 'telebirr';
  let reference = '';
  let file: File | null = null;
  let previewUrl: string | null = null;
  let loading = false;
  let error = '';
  let success = false;

  const render = () => {
    if (success) {
      root.innerHTML = `
        <div class="container" style="max-width:28rem;text-align:center;padding:3rem 1rem;">
          <div class="panel-card">
            <h1 style="font-size:1.5rem;margin-bottom:0.5rem;">Payment Submitted!</h1>
            <p style="font-size:0.9rem;color:var(--color-muted);">Your payment screenshot has been submitted for review. Redirecting to Dashboard…</p>
          </div>
        </div>
      `;
      return;
    }

    root.innerHTML = `
      <div class="container" style="max-width:38rem;">
        <h1 style="font-size:1.85rem;margin-bottom:0.25rem;">ክፍያ ያስረክቡ</h1>
        <p style="font-size:0.9rem;color:var(--color-muted);margin-bottom:1.5rem;">Submit your payment proof</p>

        <div class="payment-dark-card" style="margin-top:0;margin-bottom:1.5rem;">
          <h2 style="color:#fff;font-size:1.05rem;margin-bottom:0.85rem;">Pay to one of these accounts (Rahel Brhane)</h2>
          <div class="payment-row"><span>Telebirr</span><strong class="mono" style="color:#fde68a;">0942027483</strong></div>
          <div class="payment-row" style="border-bottom:none;"><span>CBE (ንግድ ባንክ)</span><strong class="mono" style="color:#fde68a;">1000748442379</strong></div>
        </div>

        ${error ? `<div class="alert alert-error" style="margin-bottom:1rem;">⚠ ${escapeHtml(error)}</div>` : ''}

        <form id="pay-form" class="panel-card" style="display:flex;flex-direction:column;gap:1.15rem;">
          <div>
            <label class="form-label">Payment Method</label>
            <div class="grid-2" style="gap:0.65rem;">
              <button type="button" data-pay-method="telebirr" class="btn btn-sm ${method === 'telebirr' ? 'btn-accent' : 'btn-outline'}">Telebirr</button>
              <button type="button" data-pay-method="cbe" class="btn btn-sm ${method === 'cbe' ? 'btn-accent' : 'btn-outline'}">CBE (ንግድ ባንክ)</button>
            </div>
          </div>

          <div>
            <label class="form-label" for="pay-ref">Transaction Reference (optional)</label>
            <input id="pay-ref" type="text" class="form-control" value="${escapeHtml(reference)}" placeholder="e.g. TXN123456789" />
          </div>

          <div>
            <label class="form-label" for="pay-file">Payment Screenshot * (PNG, JPG, WEBP — max 5MB)</label>
            <input id="pay-file" type="file" accept="image/*" class="form-control" />
            ${previewUrl ? `<img src="${previewUrl}" alt="Preview" style="max-height:200px;margin:0.85rem auto 0;border-radius:0.75rem;" />` : ''}
          </div>

          <button type="submit" class="btn btn-primary btn-block" ${!file || loading ? 'disabled' : ''}>
            ${loading ? 'Submitting...' : 'ክፍያ ያስረክቡ (Submit Payment)'}
          </button>
        </form>
      </div>
    `;

    root.querySelectorAll<HTMLElement>('[data-pay-method]').forEach((b) => {
      b.addEventListener('click', () => {
        method = b.dataset.payMethod || 'telebirr';
        render();
      });
    });

    root.querySelector('#pay-ref')?.addEventListener('input', (e) => {
      reference = (e.target as HTMLInputElement).value;
    });

    root.querySelector('#pay-file')?.addEventListener('change', (e) => {
      const f = (e.target as HTMLInputElement).files?.[0];
      if (!f) return;
      file = f;
      previewUrl = URL.createObjectURL(f);
      render();
    });

    root.querySelector('#pay-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!file) return;
      loading = true;
      error = '';
      render();
      try {
        await paymentApi.submit(bookingId, method, reference, file);
        success = true;
        render();
        setTimeout(() => onNavigate('/dashboard'), 2000);
      } catch (err) {
        error = err instanceof Error ? err.message : 'Submission failed';
        loading = false;
        render();
      }
    });
  };

  render();
  return root;
}
