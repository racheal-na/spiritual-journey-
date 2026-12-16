export function renderFooter(onNavigate: (path: string) => void): HTMLElement {
  const footer = document.createElement('footer');
  footer.className = 'footer';
  const year = new Date().getFullYear();

  footer.innerHTML = `
    <div class="container">
      <div class="footer-grid">
        <div>
          <h2 style="color:var(--color-accent);font-size:1.5rem;margin-bottom:1rem;">መንፈሳዊ ጉዞ</h2>
          <p style="color:#e2e8f0;font-size:0.9rem;line-height:1.6;margin-bottom:0.75rem;">
            ከእኛ ጋር መንፈሳዊ ጉዞ በማድረግ የበረከቱ ተሳታፊ ይሁኑ።
          </p>
          <p style="color:#94a3b8;font-size:0.78rem;line-height:1.6;">
            Spiritual Journey Management System — organizing Ethiopian Orthodox pilgrimages, monastery visits, and spiritual retreats.
          </p>
        </div>

        <div>
          <h3>ፈጣን ማያያዣዎች (Quick Links)</h3>
          <ul class="footer-links">
            <li><a href="/" data-link="/">▶ ዋና ገጽ (Home)</a></li>
            <li><a href="/#journeys" data-anchor="journeys">▶ መንፈሳዊ ጉዞዎች (Journeys)</a></li>
            <li><a href="/#destinations" data-anchor="destinations">▶ መዳረሻዎች (Destinations)</a></li>
            <li><a href="/#about" data-anchor="about">▶ ስለ ጉዞው (About)</a></li>
            <li><a href="/#faq" data-anchor="faq">▶ ተደጋጋሚ ጥያቄዎች (FAQ)</a></li>
            <li><a href="/login" data-link="/login">▶ ይግቡ (Sign In)</a></li>
            <li><a href="/register" data-link="/register">▶ ትኬት ይግዙ (Book Ticket)</a></li>
          </ul>
        </div>

        <div>
          <h3>አድራሻችን (Contact)</h3>
          <ul class="footer-links">
            <li style="color:#e2e8f0;">📍 Addis Ababa, Ethiopia</li>
            <li><a href="tel:0996947722" class="mono">📞 0996947722</a></li>
            <li style="color:#cbd5e1;font-size:0.8rem;line-height:1.6;">
              Telebirr: <strong class="mono" style="color:#fff;">0942027483</strong><br />
              CBE: <strong class="mono" style="color:#fff;">1000748442379</strong><br />
              Account Name: <strong style="color:#fff;">Rahel Brhane</strong>
            </li>
          </ul>
        </div>
      </div>

      <div style="margin-bottom:1.75rem;border-radius:1rem;background:rgba(255,255,255,0.1);border:1px solid rgba(186,117,18,0.55);padding:1rem 1.35rem;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0.75rem;">
        <p style="font-size:0.95rem;font-weight:800;color:#fde68a;">Designed by Rahel Berhane Weldemariam</p>
        <div style="display:flex;flex-wrap:wrap;gap:0.6rem;font-size:0.82rem;font-weight:700;color:#fff;" class="mono">
          <span style="background:rgba(12,57,109,0.7);padding:0.3rem 0.75rem;border-radius:0.5rem;border:1px solid rgba(255,255,255,0.15);">ID: ugr/195769/17</span>
          <span style="background:rgba(12,57,109,0.7);padding:0.3rem 0.75rem;border-radius:0.5rem;border:1px solid rgba(255,255,255,0.15);">section: 1</span>
        </div>
      </div>

      <div class="footer-bottom">
        <p>&copy; ${year} Spiritual Journey (መንፈሳዊ ጉዞ). All rights reserved.</p>
        <div class="footer-legal-btns">
          <button type="button" id="footer-privacy-btn">Privacy Policy</button>
          <button type="button" id="footer-terms-btn">Terms &amp; Conditions</button>
        </div>
      </div>
    </div>
  `;

  footer.querySelectorAll<HTMLAnchorElement>('[data-anchor]').forEach((a) => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      const id = a.dataset.anchor || '';
      if (window.location.pathname !== '/') {
        onNavigate('/');
        setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }), 80);
      } else {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });

  const openLegalModal = (type: 'privacy' | 'terms') => {
    const modal = document.createElement('div');
    modal.className = 'modal-backdrop';
    modal.innerHTML = `
      <div class="modal-card" style="max-width:32rem;">
        <div class="modal-header">
          <h4 style="font-size:1.15rem;font-weight:900;">${type === 'privacy' ? 'Privacy Policy' : 'Terms & Conditions'}</h4>
          <button type="button" class="icon-btn" id="close-legal">✕</button>
        </div>
        <div style="padding:1.5rem;font-size:0.9rem;color:var(--color-body-text);line-height:1.7;">
          ${
            type === 'privacy'
              ? '<p style="margin-bottom:0.75rem;">We collect only the personal details required to coordinate your spiritual journey registration (name, email, phone, passenger details, and payment screenshots).</p><p>Payment records are accessible solely to authorized journey administrators for verification and ticket issuance.</p>'
              : '<p style="margin-bottom:0.75rem;">Bookings are confirmed only after payment verification by an administrator. Seats are reserved temporarily and released if a payment is rejected.</p><p>Participants must present their official ticket code or QR code at departure. For cancellations or assistance, call 0996947722.</p>'
          }
        </div>
      </div>
    `;
    modal.querySelector('#close-legal')?.addEventListener('click', () => modal.remove());
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.remove();
    });
    document.body.appendChild(modal);
  };

  footer.querySelector('#footer-privacy-btn')?.addEventListener('click', () => openLegalModal('privacy'));
  footer.querySelector('#footer-terms-btn')?.addEventListener('click', () => openLegalModal('terms'));

  return footer;
}
