// The noise land.py and paint.py are drawn with: gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC nz.c -o nz.so -lm
#include <math.h>
#include <stdint.h>
#define K1 0x165667b1u
#define K2 0x27d4eb2fu
static inline float mixh(uint32_t h) { h = (h ^ (h >> 13)) * 0x4bf19f61u; h ^= h >> 16; return (h & 0xffffff) * (1.f / 16777215.f); }
static inline float hash(int x, int y) { return mixh((uint32_t)x * K1 + (uint32_t)y * K2); }
static inline float q5(float t) { return t * t * t * (t * (t * 6 - 15) + 10); }
// value noise, o octaves turned and shifted, 0..1 about 0.5
void fbm(const float *X, const float *Y, float *out, long n, int o) {
#pragma omp parallel for
  for (long k = 0; k < n; k++) {
    float x = X[k], y = Y[k], a = 1, s = 0, w = 0;
    for (int i = 0; i < o; i++) {
      int ix = (int)floorf(x), iy = (int)floorf(y); float u = q5(x - ix), v = q5(y - iy);
      s += a * ((hash(ix, iy) * (1 - u) + hash(ix + 1, iy) * u) * (1 - v) + (hash(ix, iy + 1) * (1 - u) + hash(ix + 1, iy + 1) * u) * v);
      w += a; a *= .5f; float nx = x * 1.6f - y * 1.2f + 17.3f, ny = x * 1.2f + y * 1.6f + 5.1f; x = nx; y = ny;
    }
    out[k] = s / w;
  }
}
// the nearest point of a jittered honeycomb: its place, metres to the edge between it and the next, and a number of its own
void cells(const float *X, const float *Y, float *cx, float *cy, float *ed, float *id, long n, float sp, float jit, int seed) {
#pragma omp parallel for
  for (long k = 0; k < n; k++) {
    float x = X[k] / sp, y = Y[k] / (sp * .866f), d1 = 1e9f, d2 = 1e9f, ax = 0, ay = 0, bx = 0, by = 0, h = 0; int j0 = (int)floorf(y);
    for (int j = j0 - 1; j < j0 + 3; j++) {
      float off = (j & 1) * .5f; int i0 = (int)floorf(x - off);
      for (int i = i0 - 1; i < i0 + 3; i++) {
        float px = i + off + jit * (hash(i + seed, j) - .5f), py = j + jit * (mixh((uint32_t)i * K1 + (uint32_t)(j + seed) * K2 - 0x04f542ddu) - .5f);
        float dx = (px - x) * sp, dy = (py - y) * sp * .866f, d = dx * dx + dy * dy;
        if (d < d1) { d2 = d1; bx = ax; by = ay; d1 = d; ax = px * sp; ay = py * sp * .866f; h = mixh((uint32_t)(i + 3 * seed) * K1 + (uint32_t)j * K2 + 0x28af99b5u); }
        else if (d < d2) { d2 = d; bx = px * sp; by = py * sp * .866f; }
      }
    }
    cx[k] = ax; cy[k] = ay; id[k] = h; ed[k] = (d2 - d1) / (2 * hypotf(ax - bx, ay - by) + 1e-6f);
  }
}
