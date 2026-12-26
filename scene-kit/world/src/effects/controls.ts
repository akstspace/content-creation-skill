import * as THREE from 'three'
import ranges from '../../../kit/effects.json'

export type Effects = Partial<Record<keyof typeof ranges, number>>
const uniform = <T>(value: T) => ({ value })

// Every material variant holds a reference to the same uniform, including
// those compiled on the first frame before the environment map exists.
export const fx = {
  uWhiteBalance: uniform(new THREE.Vector3()), uCurve: uniform(new THREE.Vector3()),
  uGrain: uniform(0), uGrainSeed: uniform(0), uGrainRate: uniform(0),
  uAoStrength: uniform(1), uAoRadius: uniform(1), uRimStrength: uniform(1),
  uSkinScatter: uniform(1), uCaustics: uniform(1), uVolume: uniform(1), uReflections: uniform(.6),
  uFogDensity: uniform(0), uFogHeight: uniform(20), uFogBase: uniform(0),
  uBloomStrength: uniform(1), uBloomThreshold: uniform(1.5),
}

export function effectValue(settings: Effects, key: keyof Effects) {
  const [fallback, lo, hi] = ranges[key], v = settings[key]
  return v === undefined || !Number.isFinite(v) ? fallback : THREE.MathUtils.clamp(v, lo, hi)
}

export function configureEffects(settings: Effects, studio = false, wetness = 0) {
  const get = (key: keyof Effects) => effectValue(settings, key)
  fx.uWhiteBalance.value.set(get('temperature'), get('tint'), get('saturation'))
  fx.uCurve.value.set(get('contrast'), get('shadows'), get('highlights'))
  fx.uGrain.value = get('grain'); fx.uGrainSeed.value = get('grainSeed'); fx.uGrainRate.value = get('grainRate')
  fx.uAoStrength.value = get('ao'); fx.uAoRadius.value = get('aoRadius')
  fx.uRimStrength.value = get('rim'); fx.uSkinScatter.value = get('skinScatter'); fx.uCaustics.value = get('caustics')
  fx.uReflections.value = get('reflections')
  fx.uVolume.value = get('volume'); fx.uFogHeight.value = get('fogHeight'); fx.uFogBase.value = get('fogBase')
  // Keep the studio cyclorama seamless. A lighter haze works at room scale;
  // outside, wet weather raises extinction across the entire view.
  fx.uFogDensity.value = get('fogDensity') * (settings.fogDensity === undefined ? studio ? .19 : 1 + .85 * wetness : 1)
  fx.uBloomStrength.value = get('bloom'); fx.uBloomThreshold.value = get('bloomThreshold')
  return get('shadowSoftness')
}
configureEffects({})
