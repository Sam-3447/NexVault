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

/* Rack layouts differ per site, which is why the three warehouses
   report different capacity. distanceFromDock is what makes the
   velocity ranking possible: 1 = at the loading dock. */
const RACK_PLANS = {
  'WH-MOH': [
    { id:'A', name:'Rack A', zone:'Fast-pick',       distanceFromDock:1, maxVolume:900,  maxWeight:450 },
    { id:'F', name:'Rack F', zone:'Outbound stage',  distanceFromDock:1, maxVolume:600,  maxWeight:300 },
    { id:'C', name:'Rack C', zone:'Cold zone',       distanceFromDock:2, maxVolume:800,  maxWeight:400 },
    { id:'B', name:'Rack B', zone:'Bulk overrun',    distanceFromDock:3, maxVolume:1400, maxWeight:900 },
    { id:'E', name:'Rack E', zone:'Returns staging', distanceFromDock:4, maxVolume:700,  maxWeight:350 },
    { id:'D', name:'Rack D', zone:'Reserve cage',    distanceFromDock:5, maxVolume:1200, maxWeight:700 }
  ],
  'WH-CHD': [
    { id:'A', name:'Rack A', zone:'Fast-pick',      distanceFromDock:1, maxVolume:800,  maxWeight:400 },
    { id:'B', name:'Rack B', zone:'Outbound stage', distanceFromDock:2, maxVolume:700,  maxWeight:350 },
    { id:'C', name:'Rack C', zone:'General store',  distanceFromDock:3, maxVolume:1100, maxWeight:650 },
    { id:'D', name:'Rack D', zone:'Reserve cage',   distanceFromDock:4, maxVolume:1000, maxWeight:600 },
    { id:'E', name:'Rack E', zone:'Deep store',     distanceFromDock:5, maxVolume:1300, maxWeight:800 }
  ],
  'WH-PAT': [
    { id:'A', name:'Rack A', zone:'Fast-pick',    distanceFromDock:1, maxVolume:700,  maxWeight:350 },
    { id:'B', name:'Rack B', zone:'Bulk overrun', distanceFromDock:2, maxVolume:1500, maxWeight:950 },
    { id:'C', name:'Rack C', zone:'Deep store',   distanceFromDock:4, maxVolume:1400, maxWeight:900 },
    { id:'D', name:'Rack D', zone:'Reserve cage', distanceFromDock:5, maxVolume:1200, maxWeight:700 }
  ]
};

/* Warehouses the platform admin has approved get stored separately
   and merged in here, so every page that loads this file sees them
   alongside the three the company started with. */
