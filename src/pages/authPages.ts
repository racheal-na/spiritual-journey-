import logoImg from '../assets/spiritual_journey_logo.png';
import { authStore } from '../utils/authStore';
import { escapeHtml } from '../utils/journeyHelpers';

export function renderLoginPage(onNavigate: (path: string) => void): HTMLElement {
  const root = document.createElement('div');
  root.className = 'auth-page';

  const params = new URLSearchParams(window.location.search);
  const isRegistered = params.get('registered') === 'true';
  const journeyId = params.get('journeyId');

  let error = '';
  let loading = false;

  const render = () => {
    root.innerHTML = `
      <div class="auth-card">
        <div class="auth-top-bar"></div>
        <div style="padding:2rem;">
          <div style="display:flex;justify-content:center;margin-bottom:1.25rem;">
            <img src="${logoImg}" alt="Logo" style="height:4.25rem;object-fit:contain;" />
          </div>
          <h1 style="text-align:center;font-size:1.55rem;font-weight:900;margin-bottom:0.25rem;">ወደ ሂሳብዎ ይግቡ</h1>
          <p style="text-align:center;font-size:0.86rem;color:var(--color-muted);margin-bottom:1.5rem;">Sign in to your account</p>

          ${
            isRegistered
              ? `<div class="alert alert-success" style="margin-bottom:1rem;">ምዝገባዎ ተጠናቋል! አሁን በኢሜይልዎና በይለፍ ቃልዎ ይግቡ።</div>`
              : ''
          }
          ${error ? `<div class="alert alert-error" style="margin-bottom:1rem;">⚠ ${escapeHtml(error)}</div>` : ''}

          <form id="login-form" style="display:flex;flex-direction:column;gap:1rem;">
            <div>
              <label class="form-label" for="login-email">Email Address</label>
              <input id="login-email" type="email" required class="form-control" placeholder="you@example.com" />
            </div>
            <div>
              <label class="form-label" for="login-password">Password</label>
              <input id="login-password" type="password" required class="form-control" placeholder="Your password" />
            </div>
            <button type="submit" class="btn btn-primary btn-block" ${loading ? 'disabled' : ''}>
              ${loading ? 'Signing in...' : 'ይግቡ (Sign In)'}
            </button>
          </form>

          <p style="text-align:center;font-size:0.86rem;color:var(--color-muted);margin-top:1.35rem;">
            Don't have an account?
            <a href="/register${journeyId ? `?journeyId=${encodeURIComponent(journeyId)}` : ''}" data-link="/register${journeyId ? `?journeyId=${encodeURIComponent(journeyId)}` : ''}" style="color:var(--color-accent-hover);font-weight:700;">Register here</a>
          </p>
        </div>
      </div>
    `;

    root.querySelector('#login-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = (root.querySelector('#login-email') as HTMLInputElement).value.trim();
      const password = (root.querySelector('#login-password') as HTMLInputElement).value;
      loading = true;
      error = '';
      render();
      try {
        const user = await authStore.login(email, password);
        if (user.role === 'ADMIN') onNavigate('/admin');
        else if (journeyId) onNavigate(`/dashboard?book=true&journeyId=${encodeURIComponent(journeyId)}`);
        else onNavigate('/dashboard');
      } catch (err) {
        error = err instanceof Error ? err.message : 'Login failed. Please try again.';
        loading = false;
        render();
      }
    });

    root.querySelectorAll<HTMLAnchorElement>('[data-link]').forEach((a) => {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        if (a.dataset.link) onNavigate(a.dataset.link);
      });
    });
  };

  render();
  return root;
}

export function renderRegisterPage(onNavigate: (path: string) => void): HTMLElement {
  const root = document.createElement('div');
  root.className = 'auth-page';

  const params = new URLSearchParams(window.location.search);
  const journeyId = params.get('journeyId');

  let error = '';
  let loading = false;

  const render = () => {
    root.innerHTML = `
      <div class="auth-card">
        <div class="auth-top-bar"></div>
        <div style="padding:2rem;">
          <div style="display:flex;justify-content:center;margin-bottom:1.25rem;">
            <img src="${logoImg}" alt="Logo" style="height:4.25rem;object-fit:contain;" />
          </div>
          <h1 style="text-align:center;font-size:1.55rem;font-weight:900;margin-bottom:0.25rem;">ሂሳብ ይክፈቱ</h1>
          <p style="text-align:center;font-size:0.86rem;color:var(--color-muted);margin-bottom:1.5rem;">Create your account to book tickets</p>

          ${error ? `<div class="alert alert-error" style="margin-bottom:1rem;">⚠ ${escapeHtml(error)}</div>` : ''}

          <form id="reg-form" style="display:flex;flex-direction:column;gap:0.9rem;">
            <div>
              <label class="form-label" for="reg-name">Full Name / ሙሉ ስም</label>
              <input id="reg-name" type="text" required class="form-control" placeholder="Your full name" />
            </div>
            <div>
              <label class="form-label" for="reg-email">Email Address</label>
              <input id="reg-email" type="email" required class="form-control" placeholder="you@example.com" />
            </div>
            <div>
              <label class="form-label" for="reg-phone">Phone Number / ስልክ ቁጥር</label>
              <input id="reg-phone" type="tel" required class="form-control" placeholder="09xxxxxxxx" />
            </div>
            <div>
              <label class="form-label" for="reg-password">Password</label>
              <input id="reg-password" type="password" required class="form-control" placeholder="Create a password" />
            </div>
            <div>
              <label class="form-label" for="reg-confirm">Confirm Password</label>
              <input id="reg-confirm" type="password" required class="form-control" placeholder="Repeat password" />
            </div>
            <button type="submit" class="btn btn-primary btn-block" ${loading ? 'disabled' : ''}>
              ${loading ? 'Creating Account...' : 'ሂሳብ ይፍጠሩ (Register)'}
            </button>
          </form>

          <p style="text-align:center;font-size:0.86rem;color:var(--color-muted);margin-top:1.35rem;">
            Already have an account?
            <a href="/login" data-link="/login" style="color:var(--color-accent-hover);font-weight:700;">Sign in</a>
          </p>
        </div>
      </div>
    `;

    root.querySelector('#reg-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = (root.querySelector('#reg-name') as HTMLInputElement).value.trim();
      const email = (root.querySelector('#reg-email') as HTMLInputElement).value.trim();
      const phone = (root.querySelector('#reg-phone') as HTMLInputElement).value.trim();
      const password = (root.querySelector('#reg-password') as HTMLInputElement).value;
      const confirm = (root.querySelector('#reg-confirm') as HTMLInputElement).value;

      if (password !== confirm) {
        error = 'Passwords do not match';
        render();
        return;
      }

      loading = true;
      error = '';
      render();
      try {
        await authStore.register({ name, email, phone, password });
        if (journeyId) onNavigate(`/dashboard?book=true&journeyId=${encodeURIComponent(journeyId)}`);
        else onNavigate('/dashboard');
      } catch (err) {
        error = err instanceof Error ? err.message : 'Registration failed. Please try again.';
        loading = false;
        render();
      }
    });

    root.querySelectorAll<HTMLAnchorElement>('[data-link]').forEach((a) => {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        if (a.dataset.link) onNavigate(a.dataset.link);
      });
    });
  };

  render();
  return root;
}
