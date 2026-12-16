import logoImg from '../assets/spiritual_journey_logo.png';
import { authStore } from '../utils/authStore';
import { svgIcon } from '../utils/icons';
import { escapeHtml } from '../utils/journeyHelpers';

export function renderNavbar(currentPath: string, onNavigate: (path: string) => void): HTMLElement {
  const header = document.createElement('nav');
  header.className = 'navbar';

  const { user, isAuthenticated, isAdmin } = authStore;
  const isDashOrAdmin = currentPath.startsWith('/dashboard') || currentPath.startsWith('/admin');

  const firstName = user?.name ? escapeHtml(user.name.split(' ')[0]) : 'User';
  const fullName = user?.name ? escapeHtml(user.name) : '';
  const email = user?.email ? escapeHtml(user.email) : '';

  header.innerHTML = `
    <div class="container">
      <div class="navbar-inner">
        <a href="/" data-link="/" class="navbar-logo">
          <img src="${logoImg}" alt="Spiritual Journey Logo" />
        </a>

        <div class="nav-links">
          ${
            !isDashOrAdmin && !isAuthenticated
              ? `<a href="/" data-link="/" class="nav-link ${currentPath === '/' ? 'active' : ''}">Home</a>`
              : ''
          }
          ${
            isAuthenticated && !isAdmin
              ? `<a href="/dashboard" data-link="/dashboard" class="nav-link ${currentPath.startsWith('/dashboard') ? 'active' : ''}">Dashboard</a>`
              : ''
          }
          ${
            !isDashOrAdmin
              ? `
            <a href="/#journeys" data-anchor="journeys" class="nav-link">Journeys</a>
            <a href="/#destinations" data-anchor="destinations" class="nav-link">Destinations</a>
            <a href="/#about" data-anchor="about" class="nav-link">About</a>
            <a href="/#faq" data-anchor="faq" class="nav-link">FAQ</a>
            <a href="/#contact" data-anchor="contact" class="nav-link">Contact</a>
          `
              : ''
          }
          ${
            isAdmin
              ? `<a href="/admin" data-link="/admin" class="nav-link ${currentPath.startsWith('/admin') ? 'active' : ''}" style="color: var(--color-accent); display:inline-flex; align-items:center; gap:0.35rem;">${svgIcon('shield', 16)} Admin</a>`
              : ''
          }
        </div>

        <div class="nav-actions">
          ${
            isAuthenticated && user
              ? `
            <button type="button" id="user-menu-btn" class="user-pill-btn">
              <span class="user-avatar-dot">${firstName.charAt(0).toUpperCase()}</span>
              <span>${firstName}</span>
              ${svgIcon('chevron', 14)}
            </button>
            <div id="user-dropdown" class="dropdown-menu" hidden>
              <div class="dropdown-header">
                <div style="font-weight:700;font-size:0.86rem;color:var(--color-primary);">${fullName}</div>
                <div style="font-size:0.75rem;color:var(--color-muted);">${email}</div>
              </div>
              ${
                !isAdmin
                  ? `
                <button type="button" class="dropdown-item" data-nav="/dashboard">Dashboard</button>
                <button type="button" class="dropdown-item" data-nav="/dashboard?book=true">Book Ticket</button>
              `
                  : `<button type="button" class="dropdown-item" data-nav="/admin">Admin Dashboard</button>`
              }
              <button type="button" id="nav-logout-btn" class="dropdown-item danger">Sign Out</button>
            </div>
          `
              : `
            <a href="/login" data-link="/login" class="btn btn-sm nav-desktop-action" style="color:var(--color-primary);padding:0.45rem 0.65rem;">Log In</a>
            <a href="/login?role=admin" data-link="/login?role=admin" class="btn btn-outline btn-sm nav-desktop-action" style="border-radius:9999px;padding:0.42rem 0.85rem;font-size:0.76rem;">
              ${svgIcon('shield', 14)} Admin
            </a>
            <a href="/register" data-link="/register" class="btn btn-accent btn-sm" style="border-radius:9999px;white-space:nowrap;">
              ${svgIcon('ticket', 14)} Book Ticket
            </a>
          `
          }

          <button type="button" id="mobile-menu-toggle" class="mobile-toggle" aria-label="Toggle navigation menu">
            ${svgIcon('menu', 22)}
          </button>
        </div>
      </div>
    </div>

    <div id="mobile-drawer" class="mobile-drawer" hidden>
      <a href="/" data-link="/" class="mobile-drawer-link">ዋና ገጽ (Home)</a>
      <a href="/#journeys" data-anchor="journeys" class="mobile-drawer-link">ጉዞዎች (Journeys)</a>
      <a href="/#destinations" data-anchor="destinations" class="mobile-drawer-link">መዳረሻዎች (Destinations)</a>
      <a href="/#about" data-anchor="about" class="mobile-drawer-link">ስለ ጉዞው (About)</a>
      <a href="/#faq" data-anchor="faq" class="mobile-drawer-link">ጥያቄዎች (FAQ)</a>
      <a href="/#contact" data-anchor="contact" class="mobile-drawer-link">አድራሻችን (Contact)</a>
      ${
        isAuthenticated
          ? `
        ${
          !isAdmin
            ? `<a href="/dashboard" data-link="/dashboard" class="mobile-drawer-link">ዳሽቦርድ (Dashboard)</a>
               <a href="/dashboard?book=true" data-link="/dashboard?book=true" class="mobile-drawer-link">ትኬት ይቁረጡ (Book Ticket)</a>`
            : `<a href="/admin" data-link="/admin" class="mobile-drawer-link">Admin Dashboard</a>`
        }
        <button type="button" id="mobile-logout-btn" class="mobile-drawer-link" style="background:none;border:none;color:var(--color-red);text-align:left;">Sign Out</button>
      `
          : `
        <a href="/login" data-link="/login" class="btn btn-outline btn-block">Log In</a>
        <a href="/login?role=admin" data-link="/login?role=admin" class="btn btn-primary btn-block">${svgIcon('shield', 15)} Login as Admin</a>
        <a href="/register" data-link="/register" class="btn btn-accent btn-block">ትኬት ይቁረጡ (Book Ticket)</a>
      `
      }
    </div>
  `;

  const menuBtn = header.querySelector('#user-menu-btn');
  const dropdown = header.querySelector('#user-dropdown') as HTMLElement | null;
  if (menuBtn && dropdown) {
    menuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      dropdown.hidden = !dropdown.hidden;
    });
    document.addEventListener('click', () => {
      dropdown.hidden = true;
    });
    dropdown.querySelectorAll<HTMLElement>('[data-nav]').forEach((el) => {
      el.addEventListener('click', () => {
        dropdown.hidden = true;
        const target = el.dataset.nav;
        if (target) onNavigate(target);
      });
    });
  }

  const logoutHandler = () => {
    authStore.logout();
    onNavigate('/');
  };
  header.querySelector('#nav-logout-btn')?.addEventListener('click', logoutHandler);
  header.querySelector('#mobile-logout-btn')?.addEventListener('click', logoutHandler);

  const mobileToggle = header.querySelector('#mobile-menu-toggle');
  const mobileDrawer = header.querySelector('#mobile-drawer') as HTMLElement | null;
  if (mobileToggle && mobileDrawer) {
    mobileToggle.addEventListener('click', () => {
      mobileDrawer.hidden = !mobileDrawer.hidden;
    });
  }

  header.querySelectorAll<HTMLAnchorElement>('[data-anchor]').forEach((a) => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      const id = a.dataset.anchor;
      if (mobileDrawer) mobileDrawer.hidden = true;
      if (window.location.pathname !== '/') {
        onNavigate('/');
        setTimeout(() => {
          document.getElementById(id || '')?.scrollIntoView({ behavior: 'smooth' });
        }, 80);
      } else {
        document.getElementById(id || '')?.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });

  return header;
}
