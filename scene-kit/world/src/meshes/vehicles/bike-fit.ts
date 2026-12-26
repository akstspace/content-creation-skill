// Shared by the cycle mesh and pose solver. Keep independent of the renderer:
// the cast and rig bundles also use the solver in Node.
export const CITY = { r: 0.352, front: -0.57, back: 0.56, crank: [0.29, 0.13, 0.17], pedalX: .148, grip: [0.298, 1.077, -0.09], saddle: [1.02, 0.42], riddenSeat: [.89, .37] } as const
