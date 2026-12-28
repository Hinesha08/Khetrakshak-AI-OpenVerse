export const MEDIA_ASSETS = {
  heroFarmland: '/src/assets/images/hero_farmland_dawn_1798364404813.jpg',
  cropInspection: '/src/assets/images/crop_inspection_hand_1798364404209.jpg',
  frostField: '/src/assets/images/frost_morning_field_1798364405851.jpg',
  aerialFarm: '/src/assets/images/indian_farmland_aerial_1798364405530.jpg',
  agronomyDesk: '/src/assets/images/pathshala_agronomy_1798364403895.jpg',
  dripIrrigation: '/src/assets/images/drip_irrigation_field_1798405800769.jpg',
  soilHealth: '/src/assets/images/soil_health_hands_1798405800477.jpg',
  grainHarvest: '/src/assets/images/grain_harvest_golden_1798405802178.jpg',
  appleOrchard: '/src/assets/images/apple_orchard_canopy_1798405800811.jpg',
} as const;

export type MediaAssetKey = keyof typeof MEDIA_ASSETS;
