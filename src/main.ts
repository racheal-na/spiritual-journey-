import './styles/tokens.css';
import './styles/layout.css';
import './styles/sections.css';

import { renderNavbar } from './components/navbar';
import { renderFooter } from './components/footer';
import { renderHomePage } from './pages/homePage';
import { renderJourneyDetailsPage } from './pages/journeyDetailsPage';
import { renderLoginPage, renderRegisterPage } from './pages/authPages';
import { renderDashboardPage, renderSubmitPaymentPage } from './pages/dashboardPage';
import { renderAdminPage } from './pages/adminPage';
import { authStore } from './utils/authStore';

const appEl = document.getElementById('app')!;

function navigate(path: string): void {
  if (window.location.pathname + window.location.search !== path) {
    window.history.pushState({}, '', path);
  }
  window.scrollTo({ top: 0 });
  renderRoute();
}

function renderRoute(): void {
  const path = window.location.pathname;

  if (authStore.isLoading) {
    appEl.innerHTML = `<div class="spinner-wrap"><div class="spinner"></div></div>`;
    return;
  }

  // Protected route guards
  if (path.startsWith('/dashboard') || path.startsWith('/submit-payment')) {
    if (!authStore.isAuthenticated) {
      window.history.replaceState({}, '', '/login');
      renderRoute();
      return;
    }
  }
  if (path.startsWith('/admin')) {
    if (!authStore.isAuthenticated) {
      window.history.replaceState({}, '', '/login');
      renderRoute();
      return;
    }
    if (!authStore.isAdmin) {
      window.history.replaceState({}, '', '/');
      renderRoute();
      return;
    }
  }

  // Legacy redirects matching React App.tsx
  if (path === '/book-ticket') {
    window.history.replaceState({}, '', '/dashboard?book=true');
    renderRoute();
    return;
  }
  if (path === '/my-bookings') {
    window.history.replaceState({}, '', '/dashboard');
    renderRoute();
    return;
  }

  appEl.innerHTML = '';

  // Admin has its own dedicated shell (no public navbar/footer)
  if (path === '/admin') {
    appEl.appendChild(renderAdminPage(navigate));
    return;
  }

  const shell = document.createElement('div');
  shell.className = 'app-shell';

  const navbar = renderNavbar(path, navigate);
  const main = document.createElement('main');
  main.className = 'main-content';

  if (path === '/' || path === '') {
    main.appendChild(renderHomePage(navigate));
  } else if (path.startsWith('/journeys/')) {
    const id = path.replace('/journeys/', '').split('/')[0];
    main.appendChild(renderJourneyDetailsPage(id, navigate));
  } else if (path === '/login') {
    main.appendChild(renderLoginPage(navigate));
  } else if (path === '/register') {
    main.appendChild(renderRegisterPage(navigate));
  } else if (path === '/dashboard') {
    main.appendChild(renderDashboardPage(navigate));
  } else if (path.startsWith('/submit-payment/')) {
    const bookingId = path.replace('/submit-payment/', '').split('/')[0];
    main.appendChild(renderSubmitPaymentPage(bookingId, navigate));
  } else {
    main.appendChild(renderHomePage(navigate));
  }

  const footer = renderFooter(navigate);

  shell.appendChild(navbar);
  shell.appendChild(main);
  shell.appendChild(footer);

  // Wire any top-level data-link elements in navbar/footer
  shell.querySelectorAll<HTMLAnchorElement>('[data-link]').forEach((a) => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      const target = a.dataset.link;
      if (target) navigate(target);
    });
  });

  appEl.appendChild(shell);
}

window.addEventListener('popstate', renderRoute);

authStore.hydrate().then(renderRoute);
renderRoute();
