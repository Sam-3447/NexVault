/* ==========================================================
   NEXVAULT — Sign In / Sign Up page interactions
   All user and company authentication is handled via MongoDB backend.
   Browser storage retains only the active login session & JWT token.
   ========================================================== */

/* ---------- storage keys, kept in one place ---------- */
const STORAGE = {
  role:      'nexvault-role',
  session:   'nexvault-session'
};

// Purge any legacy mock company database from browser storage
try { localStorage.removeItem('nexvault-companies'); } catch(e){}

/* ---------- where each role goes after a good sign-in ---------- */
const ROLE_DESTINATIONS = {
  'company-admin':  'company-dashboard.html',
  'supervisor':     'warehouse-select.html',
  'platform-admin': 'platform-admin.html'
};

/* ---------- labels shown on the sign-in card ---------- */
const ROLE_LABELS = {
  'company-admin':  'Company admin access',
  'supervisor':     'Supervisor access',
  'platform-admin': 'Platform admin access'
};

document.addEventListener('DOMContentLoaded', () => {
  animateSlotCards();
  initSignInForm();
  initSignUpForm();
  initPasswordToggles();
  initGoogleAuth();
});

/* ---------- which role did they pick in the modal? ---------- */
function getSelectedRole(){
  const fromUrl = new URLSearchParams(window.location.search).get('role');
  const fromStore = localStorage.getItem(STORAGE.role);
  return fromUrl || fromStore || 'company-admin';
}


/* Animate each zone card's percentage + bar fill on load,
   staggered left-to-right so the panel feels "live". */
function animateSlotCards(){
  const cards = document.querySelectorAll('.scard');
  if(!cards.length) return;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  cards.forEach((card, i) => {
    const target = parseInt(card.dataset.target, 10);
    const pctEl = card.querySelector('.scard-pct');
    const barEl = card.querySelector('.scard-bar i');
    if(reduceMotion){
      pctEl.textContent = `${target}%`;
      barEl.style.width = `${target}%`;
      return;
    }
    const delay = 250 + i * 90;
    setTimeout(() => {
      barEl.style.width = `${target}%`;
      const duration = 900;
      const start = performance.now();
      const step = (now) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        pctEl.textContent = `${Math.round(target * eased)}%`;
        if(t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }, delay);
  });
}


/* ==========================================================
   SIGN IN
   Validation is unchanged. The placeholder setTimeout is now
   a real LocalStorage check.
   ========================================================== */
function initSignInForm(){
  const form = document.getElementById('signinForm');
  if(!form) return;

  const email = document.getElementById('orgEmail');
  const password = document.getElementById('orgPassword');
  const btn = form.querySelector('.enter-btn');
  const btnText = btn.querySelector('.btn-text');
  const errorBox = document.getElementById('formError');

  let role = getSelectedRole();

  function applyRole(newRole){
    role = newRole;
    try { localStorage.setItem(STORAGE.role, newRole); } catch(e){}
    if(window.history && window.history.replaceState){
      const url = new URL(window.location.href);
      url.searchParams.set('role', newRole);
      window.history.replaceState({}, '', url);
    }
    showRoleOnCard(newRole);
  }

  // Bind interactive in-page role switcher pills
  document.querySelectorAll('[data-role-btn]').forEach(pill => {
    pill.addEventListener('click', () => {
      applyRole(pill.dataset.roleBtn);
    });
  });

  applyRole(role);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    let valid = true;
    hideError(errorBox);
    [email, password].forEach(field => field.classList.remove('field-error'));

    if(!email.value || !email.validity.valid){
      email.classList.add('field-error');
      valid = false;
    }
    if(!password.value){
      password.classList.add('field-error');
      valid = false;
    }
    if(!valid){
      const firstInvalid = form.querySelector('.field-error');
      if(firstInvalid) firstInvalid.focus();
      return;
    }

    btn.disabled = true;
    btnText.textContent = 'VERIFYING…';

    // Short pause so the state change is visible.
    setTimeout(async () => {

      const result = await checkCredentials(
        role,
        email.value.trim().toLowerCase(),
        password.value
      );

      if(result.ok){
        startSession(result.session);
        const destination = result.session.role === 'platform-admin'
          ? 'platform-admin.html'
          : (ROLE_DESTINATIONS[result.session.role || role] || 'index.html');
        window.location.href = destination;
        return;
      }

      btnText.textContent = 'ENTER WORKSPACE';
      btn.disabled = false;
      showError(errorBox, result.message);
      password.value = '';
      password.focus();

    }, 600);
  });

  [email, password].forEach(field => {
    field.addEventListener('input', () => {
      field.classList.remove('field-error');
      hideError(errorBox);
    });
  });
}


/* ---------- the actual access check ---------- */
async function checkCredentials(role, emailValue, passwordValue){
  try {
    const loginUrl = typeof getApiUrl === 'function' ? getApiUrl('/api/auth/login') : '/api/auth/login';
    const res = await fetch(loginUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: emailValue, password: passwordValue, role })
    });
    const data = await res.json();
    if(res.ok && data.success && data.token){
      try { localStorage.setItem('nexvault-jwt', data.token); } catch(err){}
      return {
        ok: true,
        session: data.user
      };
    }
    return {
      ok: false,
      message: data.message || 'Authentication failed.'
    };
  } catch(netErr) {
    console.warn('Backend not reached:', netErr);
    return {
      ok: false,
      message: 'Could not connect to authentication server. Please ensure backend is running.'
    };
  }
}


/* ---------- remember who is signed in ---------- */
function startSession(session){
  try{
    localStorage.setItem(STORAGE.session, JSON.stringify(session));
  }catch(err){
    console.warn('Could not save session:', err);
  }
}


/* ---------- show the chosen role on the card ---------- */
function showRoleOnCard(role){
  const banner = document.getElementById('roleBanner');
  const label = document.getElementById('roleLabel');
  if(label) label.textContent = ROLE_LABELS[role] || 'Company access';
  if(banner) banner.hidden = false;

  // Update In-Page Interactive Role Switcher Pills
  document.querySelectorAll('[data-role-btn]').forEach(pill => {
    pill.classList.toggle('active', pill.dataset.roleBtn === role);
  });

  const activeBadge = document.getElementById('roleActiveBadge');
  const destText = document.getElementById('roleDestText');

  const roleMeta = {
    'company-admin': {
      badge: 'COMPANY ADMIN',
      desc: 'Routes to multi-facility overview & facility ledger.',
      emailLabel: 'ORGANIZATION EMAIL',
      placeholder: 'Enter company email (e.g. ops@harborbell.com)'
    },
    'supervisor': {
      badge: 'SITE SUPERVISOR',
      desc: 'Routes to warehouse site passcode picker (Mohali, Chandigarh, Patiala).',
      emailLabel: 'SUPERVISOR / COMPANY EMAIL',
      placeholder: 'Enter authorized email (e.g. ops@harborbell.com)'
    },
    'platform-admin': {
      badge: 'PLATFORM ADMIN',
      desc: 'Routes to platform administration console (approvals & metrics).',
      emailLabel: 'ADMIN EMAIL',
      placeholder: 'admin@nexvault.internal'
    }
  };

  const currentMeta = roleMeta[role] || roleMeta['company-admin'];
  if(activeBadge) activeBadge.textContent = currentMeta.badge;
  if(destText) destText.textContent = currentMeta.desc;

  const emailField = document.getElementById('orgEmail');
  const emailLabel = document.querySelector('label[for="orgEmail"]');
  if(emailField && emailLabel){
    emailLabel.textContent = currentMeta.emailLabel;
    emailField.placeholder = currentMeta.placeholder;
  }

  // Hide Google Sign-In for Platform Admin
  const googleAuthBox = document.getElementById('googleAuthBox');
  if(googleAuthBox){
    googleAuthBox.style.display = role === 'platform-admin' ? 'none' : '';
  }
}
