'use strict';

// ============================================================================
// ITEMS
// Everything the player can keep in the inventory and place on the hotbar.
// Seed items are generated from the flower list. Future collectibles can be
// added below with their own `kind`, `name` and icon handling, then listed in
// ITEM_ORDER so they appear in the inventory.
// ============================================================================

const ITEMS = {};

for (const type of SEED_ORDER) {
  const spec = SPECIES[type];
  ITEMS[type] = {
    id: type,
    kind: 'seed',
    name: spec.name,
    seed: type,
    blurb: spec.blurb,
  };
}

const ITEM_ORDER = SEED_ORDER.slice();

function itemDef(id) {
  return ITEMS[id] || null;
}
