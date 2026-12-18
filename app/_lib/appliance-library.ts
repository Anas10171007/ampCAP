export type QuickAddAppliance = {
  id: string;
  name: string;
  wattage: number;
  hoursPerDay: number;
};

/**
 * Locked quick-add appliance library. Figures are fixed product data and must
 * not be edited. Users can still add fully custom appliances via the API.
 */
export const APPLIANCE_LIBRARY: readonly QuickAddAppliance[] = [
  { id: "ceiling-fan", name: "Ceiling fan", wattage: 80, hoursPerDay: 10 },
  { id: "pedestal-fan", name: "Pedestal fan", wattage: 60, hoursPerDay: 6 },
  { id: "split-ac-1-ton", name: "Split AC 1-ton", wattage: 1300, hoursPerDay: 6 },
  { id: "split-ac-1-5-ton", name: "Split AC 1.5-ton", wattage: 1800, hoursPerDay: 6 },
  { id: "split-ac-2-ton", name: "Split AC 2-ton", wattage: 2200, hoursPerDay: 6 },
  {
    id: "inverter-ac-1-ton",
    name: "Inverter AC 1-ton (steady-state)",
    wattage: 700,
    hoursPerDay: 6,
  },
  {
    id: "inverter-ac-1-5-ton",
    name: "Inverter AC 1.5-ton (steady-state)",
    wattage: 1000,
    hoursPerDay: 6,
  },
  { id: "room-window-ac", name: "Room/window AC", wattage: 1500, hoursPerDay: 6 },
  { id: "refrigerator", name: "Refrigerator", wattage: 180, hoursPerDay: 24 },
  { id: "microwave", name: "Microwave", wattage: 1000, hoursPerDay: 0.3 },
  { id: "electric-kettle", name: "Electric kettle", wattage: 1500, hoursPerDay: 0.2 },
  { id: "blender-juicer", name: "Blender/juicer", wattage: 400, hoursPerDay: 0.1 },
  { id: "water-dispenser", name: "Water dispenser", wattage: 120, hoursPerDay: 24 },
  { id: "washing-machine", name: "Washing machine", wattage: 650, hoursPerDay: 0.5 },
  { id: "clothes-iron", name: "Clothes iron", wattage: 1100, hoursPerDay: 0.3 },
  { id: "electric-geyser", name: "Electric geyser", wattage: 2000, hoursPerDay: 1 },
  { id: "water-motor-0-5hp", name: "Water motor 0.5HP", wattage: 400, hoursPerDay: 1 },
  { id: "water-motor-1hp", name: "Water motor 1HP", wattage: 750, hoursPerDay: 1 },
  { id: "led-bulb", name: "LED bulb", wattage: 10, hoursPerDay: 6 },
  { id: "led-tube-light", name: "LED tube light", wattage: 18, hoursPerDay: 6 },
  { id: "led-tv-32-42", name: 'LED TV 32-42"', wattage: 110, hoursPerDay: 5 },
  { id: "laptop", name: "Laptop", wattage: 80, hoursPerDay: 5 },
  { id: "mobile-charger", name: "Mobile charger", wattage: 10, hoursPerDay: 2 },
];
