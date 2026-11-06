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
