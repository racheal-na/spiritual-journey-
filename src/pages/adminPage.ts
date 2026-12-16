import { adminApi, journeyApi } from '../api/client';
import type {
  AdminStats,
  AdminUserRecord,
  Booking,
  Journey,
  TicketVerifyResult,
} from '../types/models';
import { authStore } from '../utils/authStore';
import { escapeHtml, formatJourneyDate } from '../utils/journeyHelpers';
import {
  PLACE_PRESETS,
  addStoreJourney,
  compressImageFileToDataUrl,
  mergeWithJourneyStore,
  removeStoreJourney,
  resetDefaultStoreJourneys,
  resolvePlaceImageByText,
  saveJourneyImage,
} from '../utils/journeyStore';
import { renderQrSvg } from '../utils/qrSvg';
import { verifyReceiptImage, type ReceiptVerificationResult } from '../utils/receiptVerifier';

type AdminTab = 'overview' | 'pending' | 'approved' | 'users' | 'rejected' | 'journeys' | 'scanner';

interface Html5QrcodeInstance {
  start: (
    cameraIdOrConfig: { facingMode: string },
    config: { fps: number; qrbox: { width: number; height: number } },
    onSuccess: (decodedText: string) => void,
    onFailure: () => void
  ) => Promise<void>;
  stop: () => Promise<void>;
  clear: () => void;
}

async function loadHtml5QrcodeClass(): Promise<(new (id: string) => Html5QrcodeInstance) | null> {
  const win = window as unknown as { Html5Qrcode?: new (id: string) => Html5QrcodeInstance };
  if (win.Html5Qrcode) return win.Html5Qrcode;
  return new Promise((resolve) => {
    const existing = document.getElementById('html5-qrcode-cdn');
    if (existing) {
      existing.addEventListener('load', () => resolve(win.Html5Qrcode || null));
      existing.addEventListener('error', () => resolve(null));
      return;
    }
    const script = document.createElement('script');
    script.id = 'html5-qrcode-cdn';
    script.src = 'https://unpkg.com/html5-qrcode@2.3.8/html5-qrcode.min.js';
    script.async = true;
    script.onload = () => resolve(win.Html5Qrcode || null);
    script.onerror = () => resolve(null);
    document.body.appendChild(script);
  });
}

export function renderAdminPage(onNavigate: (path: string) => void): HTMLElement {
  const root = document.createElement('div');
  root.className = 'admin-shell';

  let tab: AdminTab = 'overview';
  let stats: AdminStats | null = null;
  let bookings: Booking[] = [];
  let users: AdminUserRecord[] = [];
  let journeys: Journey[] = [];
  let loading = true;
  let actionMsg = '';
  let userSearch = '';
  let approvedSearch = '';
  let selectedBooking: Booking | null = null;
  let rejectReason = '';
  let ocrResult: ReceiptVerificationResult | null = null;
  let scanningOcr = false;

  let scanResult: TicketVerifyResult | null = null;
  let scanError = '';
  let manualTicketCode = '';
  let journeyDraft = {
    title: '',
    destination: '',
    departureLocation: '',
    spiritualPurpose: '',
    journeyDate: '',
    departureTime: '',
    price: '250',
    totalCapacity: '50',
    description: '',
    imageUrl: '',
    saveTarget: 'BOTH' as 'BOTH' | 'STORE',
  };

  let cameraInstance: Html5QrcodeInstance | null = null;

  const stopCamera = async () => {
    if (cameraInstance) {
      try {
        await cameraInstance.stop();
      } catch {
        // ignore
      }
      try {
        cameraInstance.clear();
      } catch {
        // ignore
      }
      cameraInstance = null;
    }
  };

  const runOcr = async (url: string, amount: number) => {
    scanningOcr = true;
    ocrResult = null;
    render();
    try {
      ocrResult = await verifyReceiptImage(url, amount);
    } finally {
      scanningOcr = false;
      render();
    }
  };

  const verifyTicketCode = async (raw: string) => {
    let code = raw.trim();
    try {
      const parsed = JSON.parse(raw) as { ticketCode?: string };
      if (parsed.ticketCode) code = String(parsed.ticketCode).trim();
    } catch {
      // plain ticket code
    }
    if (!code) return;
    scanError = '';
    scanResult = null;
    render();
    try {
      scanResult = await adminApi.verifyTicket(code);
    } catch (err) {
      scanError = err instanceof Error ? err.message : 'Ticket not found or invalid';
    }
    render();
  };

  const startScannerCamera = async () => {
    const Ctor = await loadHtml5QrcodeClass();
    if (!Ctor) return;
    const elem = root.querySelector('#vanilla-qr-reader');
    if (!elem) return;
    await stopCamera();
    try {
      const qr = new Ctor('vanilla-qr-reader');
      cameraInstance = qr;
      await qr.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        async (decoded) => {
          await stopCamera();
          await verifyTicketCode(decoded);
        },
        () => {}
      );
    } catch {
      // camera not available; manual fallback remains active
    }
  };

  const loadData = async () => {
    loading = true;
    render();
    try {
      const [s, b, u, j] = await Promise.all([
        adminApi.getStats(),
        adminApi.getBookings(),
        adminApi.getUsers(),
        journeyApi.getActive().catch(() => [] as Journey[]),
      ]);
      stats = s;
      bookings = b.bookings;
      users = u;
      journeys = mergeWithJourneyStore(Array.isArray(j) ? j : []);
    } catch {
      journeys = mergeWithJourneyStore([]);
    } finally {
      loading = false;
      render();
    }
  };

  const render = () => {
    if (loading) {
      root.innerHTML = `<div class="spinner-wrap" style="width:100%;"><div class="spinner"></div></div>`;
      return;
    }

    const pending = bookings.filter((b) => b.status === 'PAYMENT_SUBMITTED');
    const approved = bookings.filter((b) => b.status === 'CONFIRMED');
    const rejected = bookings.filter((b) => b.status === 'REJECTED');
    const regularUsers = users.filter((u) => u.role !== 'ADMIN');

    const filteredUsers = regularUsers.filter(
      (u) =>
        u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
        u.email.toLowerCase().includes(userSearch.toLowerCase()) ||
        u.phone.includes(userSearch)
    );

    const filteredApproved = approved.filter((b) => {
      const q = approvedSearch.toLowerCase();
      return (
        (b.user?.name || '').toLowerCase().includes(q) ||
        (b.user?.phone || '').includes(q) ||
        b.passengers.some((p) => p.fullName.toLowerCase().includes(q)) ||
        Boolean(b.tickets?.some((t) => t.ticketCode.includes(q)))
      );
    });

    const navItems: { id: AdminTab; label: string; count?: number }[] = [
      { id: 'overview', label: '📊 Overview' },
      { id: 'pending', label: '⏳ Pending', count: pending.length },
      { id: 'approved', label: '✅ Approved', count: approved.length },
      { id: 'users', label: '👥 All Users', count: regularUsers.length },
      { id: 'rejected', label: '❌ Rejected', count: rejected.length },
      { id: 'journeys', label: '🧭 Journeys', count: journeys.length },
      { id: 'scanner', label: '📷 QR Scanner' },
    ];

    root.innerHTML = `
      <aside class="admin-sidebar">
        <div style="display:flex;justify-content:space-between;align-items:center;padding:0.5rem 0.75rem 1.25rem;">
          <strong style="font-family:var(--font-serif);font-size:1.35rem;color:#f59e0b;">ADMIN</strong>
          <a href="/" data-link="/" style="font-size:0.75rem;color:#94a3b8;">Home</a>
        </div>
        <div style="flex:1;">
          ${navItems
            .map(
              (n) => `<button type="button" class="admin-nav-btn ${tab === n.id ? 'active' : ''}" data-admin-tab="${n.id}">
                <span>${n.label}</span>
                ${typeof n.count === 'number' ? `<span class="badge" style="background:rgba(255,255,255,0.16);color:#fff;">${n.count}</span>` : ''}
              </button>`
            )
            .join('')}
        </div>
        <button type="button" id="admin-logout-btn" class="admin-nav-btn" style="color:#fca5a5;">🚪 Logout</button>
      </aside>

      <div class="admin-main">
        <div class="admin-mobile-bar">
          ${navItems
            .map(
              (n) => `<button type="button" class="btn btn-sm" data-admin-tab="${n.id}" style="background:${tab === n.id ? '#d97706' : '#1e293b'};color:#fff;">${n.label}</button>`
            )
            .join('')}
        </div>

        ${actionMsg ? `<div class="alert alert-info" style="margin-bottom:1.25rem;">${escapeHtml(actionMsg)}</div>` : ''}

        ${
          tab === 'overview' && stats
            ? `
          <h2 style="font-size:1.75rem;margin-bottom:1.25rem;">Overview</h2>
          <div class="grid-5" style="margin-bottom:1.5rem;">
            <div class="stat-card"><div class="stat-value mono">${stats.totalUsers}</div><small>Total Users</small></div>
            <div class="stat-card"><div class="stat-value mono">${stats.pendingPayments}</div><small>Pending</small></div>
            <div class="stat-card"><div class="stat-value mono">${stats.confirmedBookings}</div><small>Approved</small></div>
            <div class="stat-card"><div class="stat-value mono">${stats.ticketsIssued}</div><small>Tickets Issued</small></div>
            <div class="stat-card"><div class="stat-value mono">${(stats.totalRevenue || 0).toLocaleString()}</div><small>Revenue (ETB)</small></div>
          </div>

          <div class="panel-card">
            <h3 style="font-size:1.15rem;margin-bottom:1rem;">Recent Pending Payments</h3>
            ${
              pending.length === 0
                ? `<p style="color:var(--color-muted);font-size:0.88rem;">No pending payments.</p>`
                : pending
                    .slice(0, 5)
                    .map(
                      (b) => `<div style="display:flex;justify-content:space-between;align-items:center;padding:0.85rem;background:var(--color-bg-main);border-radius:0.75rem;margin-bottom:0.6rem;">
                        <div><strong>${escapeHtml(b.user?.name || 'User')}</strong><div style="font-size:0.8rem;color:var(--color-muted);">${b.numberOfTickets} Ticket(s) — ${b.totalAmount} ETB</div></div>
                        <button type="button" class="btn btn-accent btn-sm" data-review-id="${b.id}">Review Now</button>
                      </div>`
                    )
                    .join('')
            }
          </div>
        `
            : ''
        }

        ${
          tab === 'pending'
            ? `
          <h2 style="font-size:1.75rem;margin-bottom:1.25rem;">Pending Payments (${pending.length})</h2>
          ${
            pending.length === 0
              ? `<div class="empty-box">All caught up! No pending payments.</div>`
              : `<div class="grid-3">${pending
                  .map(
                    (b) => `<div class="panel-card" style="display:flex;flex-direction:column;gap:0.75rem;">
                      <span class="badge badge-limited" style="align-self:flex-start;">NEEDS REVIEW</span>
                      <h3 style="font-size:1.15rem;">${escapeHtml(b.user?.name || '')}</h3>
                      <div style="font-size:0.82rem;color:var(--color-muted);">${escapeHtml(b.user?.email || '')} • ${escapeHtml(b.user?.phone || '')}</div>
                      <div class="journey-meta-box">
                        <div class="meta-row"><span>Method</span><strong>${escapeHtml(b.payment?.paymentMethod || 'N/A')}</strong></div>
                        <div class="meta-row"><span>Amount</span><strong>${b.totalAmount} ETB</strong></div>
                        <div class="meta-row"><span>Tickets</span><strong>${b.numberOfTickets}</strong></div>
                      </div>
                      <button type="button" class="btn btn-primary btn-block" data-review-id="${b.id}">Review Screenshot &amp; Verify</button>
                    </div>`
                  )
                  .join('')}</div>`
          }
        `
            : ''
        }

        ${
          tab === 'approved'
            ? `
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:1rem;margin-bottom:1.25rem;">
            <h2 style="font-size:1.75rem;">Approved Bookings (${approved.length})</h2>
            <input id="adm-app-search" class="form-control" style="max-width:18rem;" value="${escapeHtml(approvedSearch)}" placeholder="Search by name, phone, ticket #..." />
          </div>
          <div style="display:flex;flex-direction:column;gap:1rem;">
            ${
              filteredApproved.length === 0
                ? `<div class="empty-box">No approved bookings match your search.</div>`
                : filteredApproved
                    .map(
                      (b) => `<div class="panel-card">
                        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.85rem;">
                          <strong class="mono">#${escapeHtml(b.bookingNumber)}</strong>
                          <span style="font-size:0.78rem;color:var(--color-muted);">${escapeHtml(formatJourneyDate(b.createdAt))}</span>
                        </div>
                        <div class="grid-2">
                          <div>
                            <h3 style="font-size:1.2rem;margin-bottom:0.25rem;">${escapeHtml(b.user?.name || '')}</h3>
                            <p style="font-size:0.84rem;color:var(--color-muted);">${escapeHtml(b.user?.email || '')} • ${escapeHtml(b.user?.phone || '')}</p>
                            <p style="font-size:0.86rem;margin-top:0.5rem;"><strong>${b.totalAmount} ETB</strong> (${b.numberOfTickets} tickets)</p>
                          </div>
                          <div class="grid-2" style="gap:0.65rem;">
                            ${(b.tickets || [])
                              .map(
                                (t, idx) => `<div style="background:var(--color-emerald-bg);border:1px solid var(--color-emerald-border);border-radius:0.85rem;padding:0.75rem;text-align:center;">
                                  <div class="mono" style="font-size:1.35rem;font-weight:900;">${escapeHtml(t.ticketCode)}</div>
                                  <div style="display:flex;justify-content:center;margin:0.45rem 0;">${renderQrSvg(t.qrCodeData || t.ticketCode, 76)}</div>
                                  <small>${escapeHtml(b.passengers[idx]?.fullName || '')}</small>
                                </div>`
                              )
                              .join('')}
                          </div>
                        </div>
                      </div>`
                    )
                    .join('')
            }
          </div>
        `
            : ''
        }

        ${
          tab === 'users'
            ? `
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:1rem;margin-bottom:1.25rem;">
            <h2 style="font-size:1.75rem;">Registered Users (${regularUsers.length})</h2>
            <input id="adm-user-search" class="form-control" style="max-width:18rem;" value="${escapeHtml(userSearch)}" placeholder="Search by name, email or phone..." />
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>#</th><th>Name</th><th>Email</th><th>Phone</th><th>Bookings</th><th>Joined</th></tr></thead>
              <tbody>
                ${filteredUsers
                  .map(
                    (u, idx) => `<tr>
                      <td class="mono">${idx + 1}</td>
                      <td><strong>${escapeHtml(u.name)}</strong></td>
                      <td>${escapeHtml(u.email)}</td>
                      <td class="mono">${escapeHtml(u.phone)}</td>
                      <td>${u.bookings.length}</td>
                      <td>${escapeHtml(formatJourneyDate(u.createdAt))}</td>
                    </tr>`
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        `
            : ''
        }

        ${
          tab === 'rejected'
            ? `
          <h2 style="font-size:1.75rem;margin-bottom:1.25rem;">Rejected Bookings (${rejected.length})</h2>
          ${
            rejected.length === 0
              ? `<div class="empty-box">No rejected bookings.</div>`
              : `<div style="display:flex;flex-direction:column;gap:0.9rem;">${rejected
                  .map(
                    (b) => `<div class="panel-card" style="border-color:var(--color-red-border);">
                      <strong>${escapeHtml(b.user?.name || '')}</strong> — ${b.totalAmount} ETB
                      <div style="font-size:0.84rem;color:#991b1b;margin-top:0.35rem;">Reason: ${escapeHtml(b.payment?.rejectionReason || 'No reason provided')}</div>
                    </div>`
                  )
                  .join('')}</div>`
          }
        `
            : ''
        }

        ${
          tab === 'journeys'
            ? `
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.75rem;margin-bottom:1.25rem;">
            <h2 style="font-size:1.75rem;">Manage Journeys &amp; Place Images (${journeys.length})</h2>
            <button type="button" id="adm-reset-store" class="btn btn-outline btn-sm">Reset Sample Store Places</button>
          </div>
          <form id="adm-create-journey" class="panel-card" style="margin-bottom:1.5rem;display:flex;flex-direction:column;gap:0.9rem;">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.5rem;">
              <h3 style="font-size:1.1rem;">Add Journey &amp; Post Place Image</h3>
              <div style="display:flex;gap:0.4rem;">
                <button type="button" data-save-target="BOTH" class="btn btn-sm ${journeyDraft.saveTarget === 'BOTH' ? 'btn-primary' : 'btn-outline'}">DB + Store</button>
                <button type="button" data-save-target="STORE" class="btn btn-sm ${journeyDraft.saveTarget === 'STORE' ? 'btn-accent' : 'btn-outline'}">Store Only</button>
              </div>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:0.45rem;">
              ${PLACE_PRESETS.map(
                (p) => `<button type="button" data-preset-key="${p.key}" class="btn btn-outline btn-sm" style="gap:0.4rem;"><img src="${p.image}" alt="" style="width:1.25rem;height:1.25rem;border-radius:0.3rem;object-fit:cover;"/>${escapeHtml(p.nameEn)}</button>`
              ).join('')}
            </div>
            <div class="grid-2" style="gap:0.75rem;">
              <input name="title" required class="form-control" value="${escapeHtml(journeyDraft.title)}" placeholder="Journey Title" />
              <input name="destination" required class="form-control" value="${escapeHtml(journeyDraft.destination)}" placeholder="Destination (e.g. Aksum / Lalibela)" />
              <input name="departureLocation" required class="form-control" value="${escapeHtml(journeyDraft.departureLocation)}" placeholder="Departure Location" />
              <input name="spiritualPurpose" required class="form-control" value="${escapeHtml(journeyDraft.spiritualPurpose)}" placeholder="Spiritual Purpose" />
              <input name="journeyDate" required type="date" class="form-control" value="${escapeHtml(journeyDraft.journeyDate)}" />
              <input name="departureTime" required class="form-control" value="${escapeHtml(journeyDraft.departureTime)}" placeholder="Departure Time (e.g. 12:00 AM)" />
              <input name="price" required type="number" min="1" value="${escapeHtml(journeyDraft.price)}" class="form-control" placeholder="Price (ETB)" />
              <input name="totalCapacity" required type="number" min="1" value="${escapeHtml(journeyDraft.totalCapacity)}" class="form-control" placeholder="Capacity" />
            </div>
            <div style="background:var(--color-bg-main);padding:0.85rem;border-radius:0.85rem;border:1px solid var(--color-border-soft);display:flex;flex-direction:column;gap:0.5rem;">
              <strong style="font-size:0.8rem;">Place Image (Upload photo or paste URL)</strong>
              <div style="display:flex;gap:0.65rem;flex-wrap:wrap;align-items:center;">
                <input id="adm-new-img-file" type="file" accept="image/*" class="form-control" style="max-width:16rem;" />
                <input name="imageUrl" class="form-control" style="flex:1;min-width:14rem;" value="${journeyDraft.imageUrl.startsWith('data:') ? '' : escapeHtml(journeyDraft.imageUrl)}" placeholder="Or paste image URL..." />
              </div>
              ${journeyDraft.imageUrl ? `<img src="${journeyDraft.imageUrl}" alt="Preview" style="width:7rem;height:5rem;object-fit:cover;border-radius:0.65rem;" />` : ''}
            </div>
            <textarea name="description" required rows="3" class="form-control" placeholder="Journey description...">${escapeHtml(journeyDraft.description)}</textarea>
            <button type="submit" class="btn btn-accent" style="align-self:flex-start;">Add Journey &amp; Post Image</button>
          </form>

          <div class="grid-2">
            ${journeys
              .map((j) => {
                const img = j.imageUrl || resolvePlaceImageByText(j.title, j.destination, j.spiritualPurpose);
                return `<div class="panel-card" style="padding:0;overflow:hidden;">
                  ${img ? `<div style="position:relative;height:9.5rem;"><img src="${img}" alt="" style="width:100%;height:100%;object-fit:cover;" /><span class="badge ${j.isStoreOnly ? 'badge-limited' : 'badge-open'}" style="position:absolute;top:0.5rem;right:0.5rem;">${j.isStoreOnly ? 'Store Data' : 'Live DB'}</span></div>` : ''}
                  <div style="padding:1rem;">
                    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:0.5rem;">
                      <div><strong>${escapeHtml(j.title)}</strong><div style="font-size:0.8rem;color:var(--color-muted);">${escapeHtml(j.destination)} • ${escapeHtml(formatJourneyDate(j.journeyDate))}</div></div>
                      <span class="badge badge-soft mono">${j.price} ETB</span>
                    </div>
                    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.5rem;margin-top:0.85rem;padding-top:0.75rem;border-top:1px solid var(--color-border-soft);">
                      <span style="font-size:0.82rem;">Seats: <strong>${j.availableCapacity} / ${j.totalCapacity}</strong></span>
                      <div style="display:flex;gap:0.4rem;flex-wrap:wrap;">
                        <label class="btn btn-outline btn-sm" style="cursor:pointer;">Photo<input type="file" accept="image/*" hidden data-upload-for="${j.id}" /></label>
                        ${
                          j.isStoreOnly
                            ? `<button type="button" class="btn btn-sm" style="background:var(--color-emerald);color:#fff;" data-publish-store="${j.id}">Publish DB</button>
                               <button type="button" class="btn btn-sm" style="color:var(--color-red);" data-remove-store="${j.id}">Remove</button>`
                            : `<button type="button" class="btn btn-primary btn-sm" data-add-seats="${j.id}">+10 Seats</button>`
                        }
                      </div>
                    </div>
                  </div>
                </div>`;
              })
              .join('')}
          </div>
        `
            : ''
        }

        ${
          tab === 'scanner'
            ? `
          <div class="panel-card" style="max-width:34rem;margin:0 auto;">
            <h2 style="font-size:1.35rem;margin-bottom:0.75rem;">የትኬት QR ስካነር (Verify Ticket QR Code)</h2>
            ${
              scanResult
                ? `<div class="alert ${scanResult.valid ? 'alert-success' : 'alert-error'}" style="flex-direction:column;margin-bottom:1rem;">
                    <strong>${scanResult.valid ? 'TICKET APPROVED ✓' : 'INVALID TICKET ✗'}</strong>
                    <div>Code: <span class="mono">${escapeHtml(scanResult.ticketCode)}</span></div>
                    <div>Passenger: ${escapeHtml(scanResult.passengerName)} (${escapeHtml(scanResult.passengerPhone)})</div>
                  </div>`
                : ''
            }
            ${scanError ? `<div class="alert alert-error" style="margin-bottom:1rem;">${escapeHtml(scanError)}</div>` : ''}
            <div id="vanilla-qr-reader" style="background:#0f172a;border-radius:1rem;overflow:hidden;min-height:220px;margin-bottom:1rem;"></div>
            <button type="button" id="start-cam-btn" class="btn btn-outline btn-block" style="margin-bottom:1rem;">Start Camera Scanner</button>
            <form id="manual-verify-form" style="display:flex;gap:0.5rem;">
              <input id="manual-code-input" class="form-control mono" value="${escapeHtml(manualTicketCode)}" placeholder="Enter ticket code e.g. 01" />
              <button type="submit" class="btn btn-primary btn-sm">Verify</button>
            </form>
          </div>
        `
            : ''
        }
      </div>

      ${
        selectedBooking
          ? `
        <div class="modal-backdrop" id="review-modal-backdrop">
          <div class="modal-card">
            <div class="modal-header">
              <h3 style="font-size:1.25rem;">Review Payment</h3>
              <button type="button" class="icon-btn" id="close-review-modal">✕</button>
            </div>
            <div style="padding:1.5rem;display:flex;flex-direction:column;gap:1.1rem;">
              <div class="grid-2" style="gap:0.75rem;">
                <div class="panel-card" style="padding:0.9rem;">
                  <small style="color:var(--color-muted);">User</small>
                  <div><strong>${escapeHtml(selectedBooking.user?.name || '')}</strong></div>
                  <div style="font-size:0.82rem;">${escapeHtml(selectedBooking.user?.phone || '')}</div>
                </div>
                <div class="panel-card" style="padding:0.9rem;">
                  <small style="color:var(--color-muted);">Payment</small>
                  <div style="font-weight:900;color:var(--color-emerald);font-size:1.15rem;">${selectedBooking.totalAmount} ETB</div>
                  <div style="font-size:0.82rem;">Method: ${escapeHtml(selectedBooking.payment?.paymentMethod || '')}</div>
                </div>
              </div>

              <!-- Smart OCR Status -->
              <div class="panel-card" style="background:var(--color-bg-main);">
                <strong>Smart Screenshot Verification</strong>
                ${
                  scanningOcr
                    ? `<p style="font-size:0.82rem;color:var(--color-amber);margin-top:0.4rem;">Scanning screenshot with OCR...</p>`
                    : ocrResult
                    ? `<div style="font-size:0.82rem;margin-top:0.5rem;">
                        <div class="alert ${ocrResult.isRahelBerhane ? 'alert-success' : 'alert-error'}" style="margin-bottom:0.5rem;">
                          ${escapeHtml(ocrResult.statusMessage)}
                        </div>
                        <div>Receiver: <strong>${escapeHtml(ocrResult.detectedReceiver || 'Not detected')}</strong> • Amount: <strong>${ocrResult.detectedAmount !== null ? `${ocrResult.detectedAmount} ETB` : 'N/A'}</strong> • Date: <strong>${escapeHtml(ocrResult.detectedDate || 'N/A')}</strong></div>
                      </div>`
                    : ''
                }
              </div>

              ${
                selectedBooking.payment?.screenshotUrl
                  ? `<img src="${selectedBooking.payment.screenshotUrl}" alt="Payment Screenshot" style="max-height:340px;margin:0 auto;border-radius:1rem;border:1px solid var(--color-border-soft);" />`
                  : `<div class="empty-box">No screenshot provided</div>`
              }

              <button type="button" id="approve-pay-btn" class="btn btn-block" style="background:var(--color-emerald);color:#fff;">✓ Approve &amp; Generate Ticket(s)</button>

              <div style="background:var(--color-red-bg);border:1px solid var(--color-red-border);padding:1rem;border-radius:1rem;">
                <input id="reject-reason-input" class="form-control" style="margin-bottom:0.65rem;background:#fff;" value="${escapeHtml(rejectReason)}" placeholder="Reason for rejection..." />
                <button type="button" id="reject-pay-btn" class="btn btn-block" style="background:#fff;color:var(--color-red);border-color:var(--color-red-border);">Reject Payment</button>
              </div>
            </div>
          </div>
        </div>
      `
          : ''
      }
    `;

    root.querySelectorAll<HTMLElement>('[data-admin-tab]').forEach((b) => {
      b.addEventListener('click', async () => {
        await stopCamera();
        tab = b.dataset.adminTab as AdminTab;
        render();
      });
    });

    root.querySelector('#admin-logout-btn')?.addEventListener('click', async () => {
      await stopCamera();
      authStore.logout();
      onNavigate('/login');
    });

    root.querySelectorAll<HTMLElement>('[data-review-id]').forEach((b) => {
      b.addEventListener('click', () => {
        const found = bookings.find((bk) => bk.id === b.dataset.reviewId) || null;
        selectedBooking = found;
        tab = 'pending';
        rejectReason = '';
        if (found?.payment?.screenshotUrl) {
          runOcr(found.payment.screenshotUrl, found.totalAmount);
        } else {
          render();
        }
      });
    });

    root.querySelector('#close-review-modal')?.addEventListener('click', () => {
      selectedBooking = null;
      render();
    });

    root.querySelector('#reject-reason-input')?.addEventListener('input', (e) => {
      rejectReason = (e.target as HTMLInputElement).value;
    });

    root.querySelector('#approve-pay-btn')?.addEventListener('click', async () => {
      if (!selectedBooking?.payment?.id) return;
      try {
        await adminApi.verifyPayment(selectedBooking.payment.id, 'APPROVE');
        actionMsg = '✓ Payment approved! Tickets generated.';
        selectedBooking = null;
        await loadData();
      } catch (err) {
        actionMsg = err instanceof Error ? err.message : 'Approval failed';
        render();
      }
    });

    root.querySelector('#reject-pay-btn')?.addEventListener('click', async () => {
      if (!selectedBooking?.payment?.id || !rejectReason.trim()) return;
      try {
        await adminApi.verifyPayment(selectedBooking.payment.id, 'REJECT', rejectReason.trim());
        actionMsg = '✗ Payment rejected.';
        selectedBooking = null;
        await loadData();
      } catch (err) {
        actionMsg = err instanceof Error ? err.message : 'Rejection failed';
        render();
      }
    });

    const appSearch = root.querySelector('#adm-app-search') as HTMLInputElement | null;
    appSearch?.addEventListener('input', () => {
      const pos = appSearch.selectionStart || 0;
      approvedSearch = appSearch.value;
      render();
      const el = root.querySelector('#adm-app-search') as HTMLInputElement | null;
      if (el) { el.focus(); el.setSelectionRange(pos, pos); }
    });

    const uSearch = root.querySelector('#adm-user-search') as HTMLInputElement | null;
    uSearch?.addEventListener('input', () => {
      const pos = uSearch.selectionStart || 0;
      userSearch = uSearch.value;
      render();
      const el = root.querySelector('#adm-user-search') as HTMLInputElement | null;
      if (el) { el.focus(); el.setSelectionRange(pos, pos); }
    });

    root.querySelector('#adm-reset-store')?.addEventListener('click', () => {
      resetDefaultStoreJourneys();
      actionMsg = '✓ Restored default Ethiopian pilgrimage store places.';
      loadData();
    });

    root.querySelectorAll<HTMLElement>('[data-save-target]').forEach((b) => {
      b.addEventListener('click', () => {
        journeyDraft.saveTarget = (b.dataset.saveTarget as 'BOTH' | 'STORE') || 'BOTH';
        render();
      });
    });

    root.querySelectorAll<HTMLElement>('[data-preset-key]').forEach((b) => {
      b.addEventListener('click', () => {
        const preset = PLACE_PRESETS.find((p) => p.key === b.dataset.presetKey);
        if (!preset) return;
        const d = new Date();
        d.setDate(d.getDate() + 14);
        journeyDraft = {
          ...journeyDraft,
          title: preset.defaultTitle,
          destination: preset.defaultDestination,
          departureLocation: preset.defaultDeparture,
          spiritualPurpose: preset.defaultPurpose,
          description: preset.defaultDescription,
          price: String(preset.defaultPrice),
          journeyDate: journeyDraft.journeyDate || d.toISOString().split('T')[0],
          departureTime: journeyDraft.departureTime || 'ጠዋት 12:00 (6:00 AM)',
          imageUrl: preset.image,
        };
        render();
      });
    });

    root.querySelector('#adm-new-img-file')?.addEventListener('change', async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      journeyDraft.imageUrl = await compressImageFileToDataUrl(file);
      render();
    });

    root.querySelectorAll<HTMLInputElement>('[data-upload-for]').forEach((inp) => {
      inp.addEventListener('change', async () => {
        const file = inp.files?.[0];
        const j = journeys.find((item) => item.id === inp.dataset.uploadFor);
        if (!file || !j) return;
        const compressed = await compressImageFileToDataUrl(file);
        saveJourneyImage(j.id, j.title, j.destination, compressed);
        if (j.isStoreOnly) addStoreJourney({ ...j, imageUrl: compressed });
        actionMsg = `✓ Updated image for "${j.destination}"`;
        await loadData();
      });
    });

    root.querySelectorAll<HTMLElement>('[data-publish-store]').forEach((b) => {
      b.addEventListener('click', async () => {
        const j = journeys.find((item) => item.id === b.dataset.publishStore);
        if (!j) return;
        try {
          const created = await adminApi.createJourney({
            title: j.title,
            description: j.description,
            spiritualPurpose: j.spiritualPurpose,
            departureLocation: j.departureLocation,
            destination: j.destination,
            journeyDate: j.journeyDate,
            departureTime: j.departureTime,
            price: j.price,
            totalCapacity: j.totalCapacity,
          });
          if (j.imageUrl && created.id) saveJourneyImage(created.id, j.title, j.destination, j.imageUrl);
          removeStoreJourney(j.id);
          actionMsg = `✓ Published "${j.destination}" to database!`;
          await loadData();
        } catch {
          actionMsg = 'Could not publish to backend database.';
          render();
        }
      });
    });

    root.querySelectorAll<HTMLElement>('[data-remove-store]').forEach((b) => {
      b.addEventListener('click', () => {
        removeStoreJourney(b.dataset.removeStore || '');
        loadData();
      });
    });

    root.querySelector('#adm-create-journey')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target as HTMLFormElement);
      const title = String(fd.get('title') || '');
      const destination = String(fd.get('destination') || '');
      const departureLocation = String(fd.get('departureLocation') || '');
      const spiritualPurpose = String(fd.get('spiritualPurpose') || '');
      const journeyDate = String(fd.get('journeyDate') || '');
      const departureTime = String(fd.get('departureTime') || '');
      const price = Number(fd.get('price') || 250);
      const totalCapacity = Number(fd.get('totalCapacity') || 50);
      const description = String(fd.get('description') || '');
      const imgInput = String(fd.get('imageUrl') || '').trim();
      const chosenImg = imgInput || journeyDraft.imageUrl || resolvePlaceImageByText(title, destination, spiritualPurpose) || '';

      try {
        if (journeyDraft.saveTarget === 'STORE') {
          addStoreJourney({
            id: `store-${Date.now()}`,
            title,
            destination,
            departureLocation,
            spiritualPurpose,
            journeyDate,
            departureTime,
            price,
            totalCapacity,
            availableCapacity: totalCapacity,
            description,
            status: 'ACTIVE',
            imageUrl: chosenImg,
            isStoreOnly: true,
          });
          actionMsg = '✓ Journey & place image saved to Store!';
        } else {
          const created = await adminApi.createJourney({
            title,
            destination,
            departureLocation,
            spiritualPurpose,
            journeyDate,
            departureTime,
            price,
            totalCapacity,
            description,
          });
          if (chosenImg && created.id) saveJourneyImage(created.id, title, destination, chosenImg);
          actionMsg = '✓ New spiritual journey & image published!';
        }
        journeyDraft = { title: '', destination: '', departureLocation: '', spiritualPurpose: '', journeyDate: '', departureTime: '', price: '250', totalCapacity: '50', description: '', imageUrl: '', saveTarget: 'BOTH' };
        await loadData();
      } catch (err) {
        actionMsg = err instanceof Error ? err.message : 'Failed to create journey';
        render();
      }
    });

    root.querySelectorAll<HTMLElement>('[data-add-seats]').forEach((b) => {
      b.addEventListener('click', async () => {
        try {
          await adminApi.updateJourneyCapacity(b.dataset.addSeats || '', { addSeats: 10 });
          actionMsg = '✓ Added 10 seats.';
          await loadData();
        } catch {
          actionMsg = 'Failed to update capacity';
          render();
        }
      });
    });

    root.querySelector('#start-cam-btn')?.addEventListener('click', startScannerCamera);

    root.querySelector('#manual-code-input')?.addEventListener('input', (e) => {
      manualTicketCode = (e.target as HTMLInputElement).value;
    });

    root.querySelector('#manual-verify-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      await stopCamera();
      await verifyTicketCode(manualTicketCode);
    });

    root.querySelectorAll<HTMLAnchorElement>('[data-link]').forEach((a) => {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        if (a.dataset.link) onNavigate(a.dataset.link);
      });
    });
  };

  loadData();
  return root;
}
