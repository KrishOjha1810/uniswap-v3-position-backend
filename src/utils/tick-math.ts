export const TICK_SPACING: Record<number, number> = {
  500: 10,      // 0.05% fee
  3000: 60,     // 0.3% fee
  10000: 200,   // 1% fee
};

export const MIN_TICK = -887272;
export const MAX_TICK = 887272;

/**
 * Convert price to tick
 * Formula: tick = floor(log(price) / log(1.0001))
 */
export function priceToTick(price: number): number {
  return Math.floor(Math.log(price) / Math.log(1.0001));
}

/**
 * Convert tick to price
 * Formula: price = 1.0001^tick
 */
export function tickToPrice(tick: number): number {
  return Math.pow(1.0001, tick);
}

/**
 * Round tick to nearest valid tick for given fee tier
 */
export function roundTickToSpacing(tick: number, feeTier: number): number {
  const spacing = TICK_SPACING[feeTier];
  if (!spacing) {
    throw new Error(`Invalid fee tier: ${feeTier}. Must be 500, 3000, or 10000`);
  }
  return Math.floor(tick / spacing) * spacing;
}

/**
 * Validate tick is within bounds and matches spacing
 */
export function validateTick(tick: number, feeTier: number): void {
  if (tick < MIN_TICK || tick > MAX_TICK) {
    throw new Error(`Tick ${tick} is out of bounds [${MIN_TICK}, ${MAX_TICK}]`);
  }
  
  const spacing = TICK_SPACING[feeTier];
  if (tick % spacing !== 0) {
    throw new Error(`Tick ${tick} is not a multiple of spacing ${spacing} for fee tier ${feeTier}`);
  }
}

/**
 * Validate tick range
 */
export function validateTickRange(tickLower: number, tickUpper: number, feeTier: number): void {
  validateTick(tickLower, feeTier);
  validateTick(tickUpper, feeTier);
  
  if (tickLower >= tickUpper) {
    throw new Error(`tickLower (${tickLower}) must be less than tickUpper (${tickUpper})`);
  }
}
