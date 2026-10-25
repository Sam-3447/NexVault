/* =====================================================================
   NEXVAULT — WAREHOUSE PICKER

   The supervisor signs in with the company account, which gets them
   this list. Getting into a warehouse needs that warehouse's own
   passcode, so one sign-in does not open every site.

   Warehouse definitions, the slot maps and the measurement helpers
   all come from floor.js, which this page loads first.
   ===================================================================== */

let chosenWarehouse = null;
let wrongAttempts = 0;
let currentCompany = 'Demo company';


document.addEventListener('DOMContentLoaded', async function(){

  // this file only runs on the picker page
  if(!document.getElementById('siteGrid')) return;

  showSignedInAs();
  if(typeof syncWarehousesForCompany === 'function'){
    try{
      await syncWarehousesForCompany(currentCompany);
    }catch(err){
      console.warn('Could not sync company warehouses from cloud:', err);
    }
  }
  renderSites();
  initPasscodeModal();

  // Asynchronously sync all sites from MongoDB Atlas Cloud
  if(typeof syncFromCloud === 'function'){
    const sites = typeof warehousesForCompany === 'function'
      ? warehousesForCompany(currentCompany)
      : WAREHOUSE_DIRECTORY.filter(entry => entry.company === currentCompany);
    await Promise.all(sites.map(s => syncFromCloud(s.id)));
    renderSites();
  }

  // Live reload on cross-tab storage changes and tab focus
  window.addEventListener('storage', function(e){
    if(e.key === FLOOR_KEYS.extraSites || e.key === FLOOR_KEYS.requests || e.key === FLOOR_KEYS.removedSites){
      if(typeof mergeApprovedSites === 'function') mergeApprovedSites();
      if(typeof syncWarehousesForCompany === 'function') syncWarehousesForCompany(currentCompany);
      renderSites();
    }
  });

  window.addEventListener('focus', function(){
    if(typeof mergeApprovedSites === 'function') mergeApprovedSites();
    if(typeof syncWarehousesForCompany === 'function') syncWarehousesForCompany(currentCompany);
    renderSites();
  });
});


/* ---------------------------------------------------------------
   Who is signed in
   --------------------------------------------------------------- */
function showSignedInAs(){
  let session = null;

  try{
    session = JSON.parse(localStorage.getItem(FLOOR_KEYS.session));
  }catch(err){
    session = null;
  }

  const banner = document.getElementById('demoBanner');
  const label = document.getElementById('companyLabel');
  const avatar = document.getElementById('whoAmI');

  if(session && session.company){
    currentCompany = session.company;
    if(label) label.textContent = session.company;
    if(avatar){
      avatar.textContent = initialsOf(session.company);
      avatar.title = session.company + ' — sign out';
    }
    if(banner) banner.hidden = true;
  }else{
    currentCompany = 'Demo company';
    if(label) label.textContent = 'Demo company';
    if(avatar) avatar.textContent = '—';
    if(banner) banner.hidden = false;
  }

  if(avatar){
    avatar.addEventListener('click', function(){
      localStorage.removeItem(FLOOR_KEYS.session);
      window.location.href = 'signin.html';
    });
  }
}


/* ---------------------------------------------------------------
   Site cards for the signed-in company.
   Newly registered companies only see their own approved sites.
   --------------------------------------------------------------- */
