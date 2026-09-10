const { Slot, Item, Allocation, Company } = require('../models');

// Helper to calculate volume in litres: (L * W * H in cm) / 1000
function volumeOf(l, w, h) {
  return Number(((l * w * h) / 1000).toFixed(2));
}

// Generate unique reference ID
function makeRef(prefix = 'U') {
  return prefix + Math.random().toString(36).slice(2, 8).toUpperCase();
}

// Safety checks for slot candidate
function slotAccepts(slot, unit) {
  const currentVol = slot.currentVolume || (slot.units || []).reduce((sum, u) => sum + (u.volume || 0), 0);
  const currentWt = slot.currentWeight || (slot.units || []).reduce((sum, u) => sum + (u.weight || 0), 0);

  if (unit.volume > slot.maxVolume) {
    return { ok: false, reason: 'Unit is larger than the slot capacity' };
  }
  if (currentVol + unit.volume > slot.maxVolume) {
    return { ok: false, reason: 'Not enough volume space left' };
  }
  if (currentWt + unit.weight > slot.maxWeight) {
    return { ok: false, reason: 'Would exceed the slot weight limit' };
  }
  const hasFragile = (slot.units || []).some(u => u.fragile);
  if (hasFragile) {
    return { ok: false, reason: 'Slot holds a fragile unit' };
  }
  if (unit.fragile && (slot.units || []).length > 0) {
    return { ok: false, reason: 'Fragile unit needs an empty slot' };
  }
  return { ok: true };
}

// Slot ranking: velocity dock distance + tie-break tightest fit
function rankSlots(candidates, unit) {
  const distances = candidates.map(s => s.distanceFromDock);
  const middle = (Math.min(...distances) + Math.max(...distances)) / 2;

  return candidates.slice().sort((a, b) => {
    const da = a.distanceFromDock;
    const db = b.distanceFromDock;

    if (unit.velocity === 'fast' && da !== db) {
      return da - db; // nearest dock first
    }
    if (unit.velocity === 'slow' && da !== db) {
      return db - da; // deepest first
    }
    if (unit.velocity === 'medium') {
      const offsetA = Math.abs(da - middle);
      const offsetB = Math.abs(db - middle);
      if (offsetA !== offsetB) return offsetA - offsetB;
    }

    // Tie-break: least free space left over
    const freeA = a.maxVolume - (a.currentVolume || 0);
    const freeB = b.maxVolume - (b.currentVolume || 0);
    return (freeA - unit.volume) - (freeB - unit.volume);
  });
}

// Rule explanation for decision transparency
function explainChoice(ranked, unit) {
  const chosen = ranked[0];
  const distances = ranked.map(s => s.distanceFromDock);
  const spread = Array.from(new Set(distances)).sort((a, b) => a - b);
  const leftover = Math.round((chosen.maxVolume - (chosen.currentVolume || 0)) - unit.volume);

  let rule = 'Tightest fit';
  let text = '';

  if (spread.length > 1 && unit.velocity === 'fast') {
    rule = 'Velocity';
    text = `Fast mover: nearest rack with room selected (${chosen.rackName || 'Rack ' + chosen.rackId} at distance ${chosen.distanceFromDock} from dock).`;
  } else if (spread.length > 1 && unit.velocity === 'slow') {
    rule = 'Velocity';
    text = `Slow mover: stored deep (${chosen.rackName || 'Rack ' + chosen.rackId} at distance ${chosen.distanceFromDock}) to leave fast pick path open.`;
  } else if (spread.length > 1 && unit.velocity === 'medium') {
    rule = 'Velocity';
    const middle = (Math.min(...distances) + Math.max(...distances)) / 2;
    text = `Medium mover: allocated toward floor center (${middle} from dock).`;
  } else {
    text = `All candidate slots had equal distance from dock; tie-break chose the tightest volume fit.`;
  }

  const tied = ranked.filter(s => s.distanceFromDock === chosen.distanceFromDock).length;
  if (rule === 'Velocity' && tied > 1) {
    text += ` ${tied} slots tied at distance ${chosen.distanceFromDock}; tightest fit resolved the tie.`;
  }

  return {
    rule,
    text,
    leftover,
    considered: ranked.length
  };
}

// Find most common refusal reason across warehouse
function whyNothingFits(slots, unit) {
  const reasons = slots.map(s => slotAccepts(s, unit).reason).filter(Boolean);
  if (reasons.length === 0) return 'No slot available';
  const tally = {};
  reasons.forEach(r => { tally[r] = (tally[r] || 0) + 1; });
  return Object.keys(tally).sort((a, b) => tally[b] - tally[a])[0];
}

/**
 * @desc    Allocate inbound stock batch across warehouse slots using First-Fit Decreasing heuristic
 * @route   POST /api/warehouse/allocate
 * @access  Public / Supervisor / Protected
 */
