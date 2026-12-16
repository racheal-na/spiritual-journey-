import logoImg from '../assets/spiritual_journey_logo.png';
import { authStore } from '../utils/authStore';
import { escapeHtml } from '../utils/journeyHelpers';

export function renderLoginPage(onNavigate: (path: string) => void): HTMLElement {
  const root = document.createElement('div');
  root.className = 'auth-page';

  const params = new URLSearchParams(window.location.search);
  const isRegistered = params.get('registered') === 'true';
  const isAdminPreset = params.get('role') === 'admin';
  const journeyId = params.get('journeyId');

  const ADMIN_EMAIL = 'admin@spiritualjourney.com';
  const ADMIN_PASS = 'admin123';

  let emailValue = isAdminPreset ? ADMIN_EMAIL : '';
  let passwordValue = isAdminPreset ? ADMIN_PASS : '';
  let error = '';
  let loading = false;

  const submitLogin = async (email: string, password: string) => {
    emailValue = email;
    passwordValue = password;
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
  };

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
              <input id="login-email" type="email" required class="form-control" value="${escapeHtml(emailValue)}" placeholder="you@example.com" />
            </div>
            <div>
              <label class="form-label" for="login-password">Password</label>
              <input id="login-password" type="password" required class="form-control" value="${escapeHtml(passwordValue)}" placeholder="Your password" />
            </div>
            <button type="submit" class="btn btn-primary btn-block" ${loading ? 'disabled' : ''}>
              ${loading ? 'Signing in...' : 'ይግቡ (Sign In)'}
            </button>
          </form>

          <!-- Instructor / Admin Login Helper -->
          <div style="margin-top:1.35rem;padding:1rem;border-radius:1rem;background:var(--color-amber-bg);border:1px solid var(--color-amber-border);">
            <div style="font-size:0.78rem;font-weight:800;color:var(--color-accent-hover);text-transform:uppercase;letter-spacing:0.05em;margin-bottom:0.45rem;">
              Instructor / Admin Access
            </div>
            <div style="font-size:0.8rem;color:var(--color-primary);line-height:1.65;margin-bottom:0.75rem;">
              <div><strong>Email:</strong> <span class="mono">${ADMIN_EMAIL}</span></div>
              <div><strong>Password:</strong> <span class="mono">${ADMIN_PASS}</span></div>
            </div>
            <div class="grid-2" style="gap:0.5rem;">
              <button type="button" id="fill-admin-btn" class="btn btn-outline btn-sm" ${loading ? 'disabled' : ''}>
                Fill Credentials
              </button>
              <button type="button" id="login-admin-btn" class="btn btn-accent btn-sm" ${loading ? 'disabled' : ''}>
                Login as Admin →
              </button>
            </div>
          </div>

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
      await submitLogin(email, password);
    });

    root.querySelector('#fill-admin-btn')?.addEventListener('click', () => {
      emailValue = ADMIN_EMAIL;
      passwordValue = ADMIN_PASS;
      render();
    });

    root.querySelector('#login-admin-btn')?.addEventListener('click', async () => {
      await submitLogin(ADMIN_EMAIL, ADMIN_PASS);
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
