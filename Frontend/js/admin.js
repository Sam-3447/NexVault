/* =====================================================================
   NEXVAULT LEDGER — company admin

   This page reads the SAME warehouse maps the supervisors write to.
   There is no separate copy of the data: when a supervisor places or
   removes stock on the floor page, the numbers here change with it.

   The company admin can look and can file a request for a new
   warehouse. They cannot touch stock — that is the supervisor's job.

   Warehouse definitions, slot maps, measurements and the request
   store all come from floor.js, which this page loads first.
   ===================================================================== */

let currentView = 'overview';
let siteFilter = 'all';
let reqFilter = 'open';
let siteSearchQuery = '';
let COMPANY = 'Demo company';


document.addEventListener('DOMContentLoaded', function(){

  // this file only runs on the ledger page
  if(!document.getElementById('siteGrid')) return;

  identifyCompany();
  renderEverything();
  syncAllCompanySitesFromCloud();

  initNav();
  initFilters();
  initReqFilters();
  initRequestModal();
  initDeleteModal();
  initRenameModal();
  initLiveRefresh();
});


/* ---------------------------------------------------------------
   Who is signed in
   --------------------------------------------------------------- */
function identifyCompany(){
  let session = null;

  try{
    session = JSON.parse(localStorage.getItem(FLOOR_KEYS.session));
  }catch(err){
    session = null;
  }

  const banner = document.getElementById('demoBanner');
  const who = document.getElementById('whoAmI');

  if(session && session.company){
    COMPANY = session.company;
    if(banner) banner.hidden = true;
  }else{
    COMPANY = 'Demo company';
    if(banner) banner.hidden = false;
  }

  setText('companyName', COMPANY);

  if(who){
    who.textContent = initialsOf(COMPANY) || '—';
    who.title = COMPANY + ' — Click to sign out';
    who.addEventListener('click', function(){
      localStorage.removeItem(FLOOR_KEYS.session);
      window.location.href = 'signin.html';
    });
  }

  const signOutBtn = document.getElementById('signOutBtn');
  if(signOutBtn){
    signOutBtn.addEventListener('click', function(){
      localStorage.removeItem(FLOOR_KEYS.session);
      window.location.href = 'signin.html';
    });
  }
}


/* ---------------------------------------------------------------
   Draw everything from current data
   --------------------------------------------------------------- */
function renderEverything(){
  renderCompanyStats();
  renderSites();
  renderRequests();
  renderNavCount();
}


/* Figures are summed only from the warehouses this company owns,
   so newly registered companies do not see other companies' hardcoded sites. */
function collectSites(){
  const mySites = typeof warehousesForCompany === 'function'
    ? warehousesForCompany(COMPANY)
    : WAREHOUSE_DIRECTORY.filter(entry => entry.company === COMPANY);

  return mySites.map(info => {
    const warehouse = loadWarehouse(info.id);
    const stats = warehouseStats(warehouse);

    return {
      info: info,
      warehouse: warehouse,
      stats: stats,
      occupied: stats.totalSlots - stats.emptySlots
    };
  });
}


function renderCompanyStats(){
  const sites = collectSites();
  const requests = requestsForCompany(COMPANY);
  const waitingRequests = requests.filter(entry => entry.status === 'pending');

  const totalSlots = sites.reduce((total, site) => total + site.stats.totalSlots, 0);
  const totalLitres = sites.reduce((total, site) => total + site.stats.totalLitres, 0);
  const usedLitres = sites.reduce((total, site) => total + site.stats.usedLitres, 0);
  const waitingUnits = sites.reduce((total, site) => total + site.stats.pending, 0);

  const average = totalLitres ? Math.round((usedLitres / totalLitres) * 100) : 0;

  setText('statSites', sites.length);
  setText('statRequests', waitingRequests.length);
  setText('statUtil', average + '%');
  setText('statSlots', totalSlots.toLocaleString());
  setText('statWaiting', waitingUnits);

  const waitingCard = document.getElementById('statWaitingCard');
  if(waitingCard) waitingCard.classList.toggle('warn', waitingUnits > 0);

  setText('ledgerSummary',
    `${sites.length} warehouses on record. Stock is placed and removed on site by supervisors; this ledger is view-only.`);
}


function barClass(percent){
  if(percent >= 85) return 'full';
  if(percent >= 65) return 'busy';
  return '';
}


function renderSites(){
  const host = document.getElementById('siteGrid');
  if(!host) return;

  let sites = collectSites();

  if(siteFilter === 'busy'){
    sites = sites.filter(site => site.stats.capacityUsed >= 65);
  }else if(siteFilter === 'roomy'){
    sites = sites.filter(site => site.stats.capacityUsed < 40);
  }

  if(siteSearchQuery){
    sites = sites.filter(site => {
      const name = (site.info.name || '').toLowerCase();
      const city = (site.info.city || '').toLowerCase();
      const id = (site.info.id || '').toLowerCase();
      const addr = (site.info.address || '').toLowerCase();
      return name.includes(siteSearchQuery) || city.includes(siteSearchQuery) || id.includes(siteSearchQuery) || addr.includes(siteSearchQuery);
    });
  }

  if(sites.length === 0){
    const isFiltered = siteFilter !== 'all' || Boolean(siteSearchQuery);
    host.innerHTML = `<div class="empty-state" style="grid-column:1/-1">
        <b>${isFiltered ? 'No warehouse matches this search or filter' : 'No warehouses registered yet'}</b>
        ${isFiltered
          ? 'Clear your search query or reset the filter tab to see all facilities.'
          : 'Use the “Submit Warehouse Request” button above to provision a new site with the platform administration team.'}
      </div>`;
    return;
  }

  host.innerHTML = sites.map(site => {
    const stats = site.stats;

