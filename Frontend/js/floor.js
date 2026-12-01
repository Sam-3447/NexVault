/* =====================================================================
   NEXVAULT — WAREHOUSE FLOOR
   Core allocation engine + floor page

   READING ORDER
     1. STORAGE / SEED      where the warehouse map lives
     2. MEASUREMENTS        volume, weight, fill percentages
     3. THE ALGORITHM       first-fit-decreasing + ranking + constraints
     4. ACTIONS             add stock, remove stock, reallocate
     5. SUGGESTIONS         what the optimizer is flagging
     6. REQUESTS            company admin asks for a new warehouse
     7. RENDER              draw everything from the data
     8. EVENTS              form handling, filters, tabs
   ===================================================================== */

/* =====================================================================
   1. STORAGE / SEED
   ===================================================================== */

const FLOOR_KEYS = {
  warehousePrefix: 'nexvault-warehouse-',   // one map per warehouse
  active:          'nexvault-active-warehouse',
  unlocked:        'nexvault-unlocked',
  session:         'nexvault-session',
  requests:        'nexvault-warehouse-requests',
  extraSites:      'nexvault-approved-warehouses',
  removedSites:    'nexvault-removed-warehouses'
};

/* =====================================================================
   THE THREE WAREHOUSES THIS COMPANY RUNS
   Each one has its own passcode and its own slot map, so stock in
   Mohali is genuinely separate from stock in Patiala.
   ===================================================================== */

let WAREHOUSE_DIRECTORY = [
  {
    id:'WH-MOH',
    name:'Mohali — Phase 8 Yard',
    city:'Mohali',
    address:'Industrial Area Phase 8, Mohali',
    passcode:'4021',
    note:'Main hub · fast-moving retail stock',
    company:'Harbor & Bell Logistics'
  },
  {
    id:'WH-CHD',
    name:'Chandigarh — Industrial Area',
    city:'Chandigarh',
    address:'Industrial Area Phase 1, Chandigarh',
    passcode:'5530',
    note:'City depot · mixed inventory',
    company:'Harbor & Bell Logistics'
  },
  {
    id:'WH-PAT',
    name:'Patiala — Rajpura Road',
    city:'Patiala',
    address:'Rajpura Road, Patiala',
    passcode:'6174',
    note:'Overflow store · bulk and slow movers',
    company:'Harbor & Bell Logistics'
  }
];

function warehouseInfo(id){
  let found = WAREHOUSE_DIRECTORY.find(entry => entry.id === id);
  if(!found && typeof loadApprovedSites === 'function'){
    const approved = loadApprovedSites();
    found = approved.find(entry => entry.id === id) || null;
    if(found && !WAREHOUSE_DIRECTORY.some(e => e.id === id)){
      WAREHOUSE_DIRECTORY.push(found);
    }
  }
  return found || null;
}

function warehousesForCompany(companyName){
  if(!companyName || companyName === 'Demo company' || companyName === 'Harbor & Bell Logistics'){
    return WAREHOUSE_DIRECTORY.filter(entry => 
      !entry.company || 
      entry.company === 'Harbor & Bell Logistics' || 
      entry.company === 'Demo company'
    );
  }
  const norm = companyName.trim().toLowerCase();
  return WAREHOUSE_DIRECTORY.filter(entry => 
    entry.company && entry.company.trim().toLowerCase() === norm
  );
}

// Fetch all approved/generated warehouses for this company live from MongoDB Atlas
async function syncWarehousesForCompany(companyName){
  if(!companyName || companyName === 'Demo company') return;
  try{
    const url = typeof getApiUrl === 'function' 
      ? getApiUrl('/api/warehouse/company/' + encodeURIComponent(companyName))
      : '/api/warehouse/company/' + encodeURIComponent(companyName);
    const res = await fetch(url);
    if(res.ok){
      const data = await res.json();
      if(data && data.success && Array.isArray(data.warehouses)){
        const approved = typeof loadApprovedSites === 'function' ? loadApprovedSites() : [];
        const removed = typeof loadRemovedSites === 'function' ? loadRemovedSites() : [];
        data.warehouses.forEach(w => {
          if(removed.includes(w.id)) return;
          const existing = WAREHOUSE_DIRECTORY.find(entry => entry.id === w.id);
          if(existing){
            existing.name = w.name;
            if(w.city) existing.city = w.city;
            if(w.passcode) existing.passcode = w.passcode;
          } else {
            WAREHOUSE_DIRECTORY.push({
              id: w.id,
              name: w.name,
              city: w.city || 'Central Hub',
              address: w.city || 'Industrial Area',
              passcode: w.passcode || '1101',
              note: `${companyName} site`,
              company: companyName
            });
          }

          const appIdx = approved.findIndex(entry => entry.id === w.id);
          if(appIdx >= 0){
            approved[appIdx].name = w.name;
            if(w.city) approved[appIdx].city = w.city;
            if(w.passcode) approved[appIdx].passcode = w.passcode;
          } else {
            approved.push({
              id: w.id,
              name: w.name,
              city: w.city || 'Central Hub',
              address: w.city || 'Industrial Area',
              passcode: w.passcode || '1101',
              note: `${companyName} site`,
              company: companyName
            });
          }
        });
        if(typeof saveApprovedSites === 'function'){
          saveApprovedSites(approved);
        }
      }
    }
  }catch(e){}
}
