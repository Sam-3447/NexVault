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
function renderConsoleStats(){
  const requests = loadRequests();
  const companies = loadCompanyAccounts();

  const waitingRequests = requests.filter(entry => entry.status === 'pending');
  const waitingCompanies = companies.filter(entry => entry.status === 'pending');

  const totalSlots = WAREHOUSE_DIRECTORY
    .reduce((total, info) => total + allSlots(loadWarehouse(info.id)).length, 0);

  setText('cStatCompanies', companies.length);
  setText('cStatCompaniesSub',
    waitingCompanies.length ? waitingCompanies.length + ' awaiting approval' : 'all approved');

  setText('cStatRequests', waitingRequests.length);
  setText('cStatRequestsSub',
    waitingRequests.length ? 'need a decision' : 'queue is clear');

  setText('cStatSites', WAREHOUSE_DIRECTORY.length);
  setText('cStatSitesSub', 'across every client');

  setText('cStatSlots', totalSlots.toLocaleString());
  setText('cStatSlotsSub', 'under management');

  const reqCard = document.getElementById('cStatRequestsCard');
  if(reqCard) reqCard.classList.toggle('warn', waitingRequests.length > 0);

  const compCard = document.getElementById('cStatCompaniesCard');
  if(compCard) compCard.classList.toggle('warn', waitingCompanies.length > 0);
}


function renderConsoleCounts(){
  const requests = loadRequests().filter(entry => entry.status === 'pending').length;
  const companies = loadCompanyAccounts().filter(entry => entry.status === 'pending').length;

  const reqBadge = document.getElementById('navReqCount');
  if(reqBadge){
    reqBadge.textContent = requests;
    reqBadge.hidden = requests === 0;
  }

  const compBadge = document.getElementById('navCompCount');
  if(compBadge){
    compBadge.textContent = companies;
    compBadge.hidden = companies === 0;
  }
}


/* ---------------------------------------------------------------
   Warehouse requests
   --------------------------------------------------------------- */
function renderRequestQueue(){
  const host = document.getElementById('requestQueue');
  if(!host) return;

  const requests = loadRequests();

  if(requests.length === 0){
    host.innerHTML = `<div class="empty">
        <b>No warehouse requests</b>
        When a company admin files one from their ledger, it lands here for a decision.
      </div>`;
    return;
  }

  host.innerHTML = requests.map(entry => `
    <div class="item ${entry.status !== 'pending' ? 'decided' : ''}">

      <div class="item-top">
        <div>
          <h3>${entry.type === 'delete' ? 'Remove ' + entry.city : entry.city}</h3>
          <div class="meta">${entry.type === 'delete' ? entry.warehouseId : entry.address}</div>
          <div class="ref">${entry.ref} · filed by ${entry.company}</div>
        </div>
        <span class="chip ${entry.status}">${statusWord(entry.status)}</span>
      </div>

