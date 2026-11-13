/* =====================================================================
   NEXVAULT CONSOLE — platform admin

   This is the NEXVAULT side of the platform, not a client's.
   Two queues sit here:

     COMPANIES   sign-ups wait for approval before they can log in
     REQUESTS    client companies asking to open a new warehouse

   Approving a warehouse request does real work: it builds a slot
   map, issues a passcode and adds the site to the directory, so it
   appears on the company's ledger and in the supervisor's picker.

   Everything it needs comes from floor.js, loaded first.
   ===================================================================== */

let consoleView = 'requests';


document.addEventListener('DOMContentLoaded', async function(){

  if(!document.getElementById('requestQueue')) return;

  guardConsole();
  initConsoleNav();
  initSignOut();
  await syncCompaniesFromBackend();
  renderConsole();
});

async function syncCompaniesFromBackend(){
  try {
    try { localStorage.removeItem('nexvault-companies'); } catch(e){}
    const listUrl = typeof getApiUrl === 'function' ? getApiUrl('/api/admin/companies') : '/api/admin/companies';
    const res = await fetch(listUrl);
    const data = await res.json();
    if(data.success && Array.isArray(data.companies)){
      const freshList = data.companies.map(c => ({
        id: c._id,
        name: c.name,
        email: c.email,
        contact: c.contact,
        requestedWarehouses: c.requestedWarehouses,
        status: c.status,
        reference: c.reference,
        warehouses: c.warehouses || []
      }));
      saveCompanyAccounts(freshList);
      renderConsole();
    }
  } catch(err) {
    console.warn('Could not sync companies from backend:', err);
  }
}


/* Only the platform admin belongs here. */
function guardConsole(){
  let session = null;

  try{
    session = JSON.parse(localStorage.getItem(FLOOR_KEYS.session));
  }catch(err){
    session = null;
  }

  const banner = document.getElementById('demoBanner');

  if(session && session.role === 'platform-admin'){
    if(banner) banner.hidden = true;
    setText('adminWho', session.email || 'Platform admin');
  }else{
    if(banner) banner.hidden = false;
    setText('adminWho', 'Demo mode');
  }
}


function renderConsole(){
  renderConsoleStats();
  renderRequestQueue();
  renderCompanyQueue();
  renderSiteTable();
  renderConsoleCounts();
}


/* ---------------------------------------------------------------
   Headline numbers
   --------------------------------------------------------------- */
