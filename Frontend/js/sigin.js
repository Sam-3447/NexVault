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

