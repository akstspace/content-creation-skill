/**
 * How high the ground is at a point, in metres: 0 on pavements and grass, a step lower on carriageways between pavements.
 * The world puts its own lookup here once it exists. Everything that moves asks for it; smooth the answer over about a metre.
 */
export const land = { at: (_x: number, _z: number): number => 0 }
