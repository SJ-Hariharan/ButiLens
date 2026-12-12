/** Array-only boundary used by the Android worker, browser worker and test runner. */
export interface Photo {
  width: number
  height: number
  data: Uint8ClampedArray | Uint8Array
}
export interface Field {
  w: number
  h: number
  data: Float32Array
}
export type Vec = { x: number, y: number }
export const clamp = (x: number, lo = 0, hi = 1) => x < lo ? lo : x > hi ? hi : x
export const median = (a: number[]) => {
  a.sort((x, y) => x - y)
  return (a[a.length >> 1] + a[(a.length - 1) >> 1]) / 2 || 0
}
export function sample(f: Field, x: number, y: number) {
  const xx = clamp(x, 0, f.w - 1.001), yy = clamp(y, 0, f.h - 1.001)
  const i = xx | 0, j = yy | 0, k = i + j * f.w
  const a = xx - i, b = yy - j, d = f.data
  return (1 - b) * (d[k] * (1 - a) + d[k + 1] * a) +
    b * (d[k + f.w] * (1 - a) + d[k + f.w + 1] * a)
}
function quantile(hist: Uint32Array, n: number, p: number) {
  let left = n * p
  for (let i = 0; i < hist.length; i++) {
    left -= hist[i]
    if (left <= 0) return i
  }
  return hist.length - 1
}

/**
 * A local ground estimate compensates for slow changes in light across cloth.
 * Calculate the lighter (or darker on reverse prints) percentile for each block,
 * then bilinearly interpolate it. Strength is relative to that local ground.
 */
export function ink(photo: Photo) {
  const { width: w, height: h, data: pixels } = photo
  const raw = new Uint8Array(w * h), hist = new Uint32Array(256)
  for (let i = 0, p = 0; i < w * h; i++, p += 4) {
    const lum = (pixels[p] * 77 + pixels[p+1] * 150 + pixels[p+2] * 29) >> 8
    raw[i] = lum
    hist[lum]++
  }
  const low = quantile(hist, w*h, .035), high = quantile(hist, w*h, .965)
  const reverse = quantile(hist, w*h, .5) < (low + high) / 2
  const spread = high - low
  const nx = Math.max(3, Math.round(5 * w / Math.max(w,h)))
  const ny = Math.max(3, Math.round(5 * h / Math.max(w,h)))
  const ground: Field = { w: nx, h: ny, data: new Float32Array(nx * ny) }
  for (let gy = 0; gy < ny; gy++) for (let gx = 0; gx < nx; gx++) {
    hist.fill(0)
    const x0 = Math.floor(gx * w/nx), x1 = Math.floor((gx+1) * w/nx)
    const y0 = Math.floor(gy * h/ny), y1 = Math.floor((gy+1) * h/ny)
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) hist[raw[y*w+x]]++
    ground.data[gy*nx+gx] = quantile(hist, (y1-y0)*(x1-x0), reverse ? .12 : .88)
  }
  const data = new Float32Array(w*h)
  let edge = 0, laplace = 0
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    const bg = sample(ground, (x+.5) * nx/w - .5, (y+.5) * ny/h - .5)
    const d = (bg - raw[i]) * (reverse ? -1 : 1)
    data[i] = clamp((d - .065 * spread) / Math.max(spread, 1), 0, 1.22)
    if (x > 0 && y > 0 && x < w-1 && y < h-1) {
      const a = raw[i-1] - raw[i+1], b = raw[i-w] - raw[i+w]
      const l = raw[i-1] + raw[i+1] + raw[i-w] + raw[i+w] - 4 * raw[i]
      edge += a*a+b*b
      laplace += l*l
    }
  }
  const focus = Math.sqrt(laplace / Math.max(edge, 1))
  return { field: { w, h, data }, spread, focus, reverse }
}

/** Box-integrating reduction keeps high frequency weave out of the grid search. */
export function reduce(f: Field, longest = 166): Field {
  const scale = Math.min(1, longest / Math.max(f.w, f.h))
  const w = Math.round(f.w*scale), h = Math.round(f.h*scale)
  const data = new Float32Array(w*h)
  for (let y = 0; y < h; y++) {
    const y0 = y*f.h/h, y1 = (y+1)*f.h/h
    for (let x = 0; x < w; x++) {
      const x0 = x*f.w/w, x1 = (x+1)*f.w/w
      let v = 0
      for (let j = y0|0; j < y1; j++) {
        let sum = 0
        for (let i = x0|0; i < x1; i++) {
          sum += (Math.min(i+1,x1) - Math.max(i,x0)) * f.data[j*f.w+i]
        }
        v += sum * (Math.min(j+1,y1) - Math.max(j,y0))
      }
      data[y*w+x] = v / ((x1-x0)*(y1-y0))
    }
  }
  return { w, h, data }
}
