// gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC light.c -o light.so -lm : how high the shade reaches, open sky, and the lava's glow
#include <math.h>
#include <string.h>
static inline float at(const float *H, int w, int h, float x, float y) { int a = (int)x, b = (int)y; float u = x - a, v = y - b; const float *p = H + (long)b * w + a; return (p[0] * (1 - u) + p[1] * u) * (1 - v) + (p[w] * (1 - u) + p[w + 1] * u) * v; }
// the height below which a spot is in shade, sun toward (dx, dy), tn its rise a cell
void sweep(const float *H, int w, int h, float dx, float dy, float tn, float far, float top, float *o) {
#pragma omp parallel for schedule(dynamic, 8)
  for (int j = 0; j < h; j++) for (int i = 0; i < w; i++) {
    float m = -60; for (float t = .7f; t < far; t += t < 60 ? .8f : 1.4f) { if (top - tn * t < m) break; float x = i + dx * t, y = j + dy * t; if (x < 0 || y < 0 || x >= w - 1 || y >= h - 1) break; float z = at(H, w, h, x, y) - tn * t; if (z > m) m = z; }
    o[(long)j * w + i] = m;
  }
}
// the share of the sky a spot sees, 0..1
void sky(const float *H, int w, int h, float cell, float *o) {
#pragma omp parallel for schedule(dynamic, 8)
  for (int j = 0; j < h; j++) for (int i = 0; i < w; i++) {
    float z0 = H[(long)j * w + i] + .4f, s = 0;
    for (int k = 0; k < 16; k++) { float c = cosf(k * .3927f), q = sinf(k * .3927f), m = 0; for (float t = 1; t * cell < 260; t = t * 1.22f + .4f) { float x = i + c * t, y = j + q * t; if (x < 0 || y < 0 || x >= w - 1 || y >= h - 1) break; float a = (at(H, w, h, x, y) - z0) / (t * cell); if (a > m) m = a; } s += 1 - m * m / (1 + m * m); }
    o[(long)j * w + i] = s / 16;
  }
}
// lava at points L (x, y, level, strength): glow, the level it comes from, and which way it lies
void glow(const float *L, int n, int w, int h, float x0, float y0, float cell, float *o) {
#pragma omp parallel for schedule(dynamic, 8)
  for (int j = 0; j < h; j++) for (int i = 0; i < w; i++) {
    float x = x0 + i * cell, y = y0 + j * cell, s = 0, l = 0, a = 0, b = 0;
    for (int k = 0; k < n; k++) { float dx = L[k * 4] - x, dy = L[k * 4 + 1] - y, d = dx * dx + dy * dy; if (d > 24000) continue; float r = L[k * 4 + 3] / (d + 150) * (1 - d / 24000); s += r; l += r * L[k * 4 + 2]; d = sqrtf(d) + 6; a += r * dx / d; b += r * dy / d; }
    float *q = o + ((long)j * w + i) * 4; q[0] = s; q[1] = s > 0 ? l / s : 0; q[2] = s > 0 ? a / s : 0; q[3] = s > 0 ? b / s : 0;
  }
}
