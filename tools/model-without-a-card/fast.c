// SPDX-License-Identifier: Apache-2.0
// y = x * W for a packed 4-bit matrix. 128 inputs and one block of outputs are unpacked at a time, so that they stay in the cache.
#include <stdint.h>
#include <immintrin.h>
static inline __attribute__((always_inline)) void block(const int K, const int32_t *q, const float *s, int in, int out, int b, const float *x, long n, float *y, float *buf) {
  for (long t = 0; t < n; t++) for (int k = 0; k < K; k++) _mm512_storeu_ps(y + t * out + b + 16 * k, _mm512_setzero_ps());
  const __m512i low = _mm512_set1_epi32(15); const __m512 eight = _mm512_set1_ps(8.f);
  for (int g = 0; g < in / 128; g++) {
    for (int r = 0; r < 16; r++) { const int32_t *qr = q + (long)(g * 16 + r) * out + b;
      for (int k = 0; k < K; k++) { __m512i v = _mm512_loadu_si512(qr + 16 * k);
        for (int j = 0; j < 8; j++) _mm512_store_ps(buf + (long)(r * 8 + j) * 16 * K + 16 * k, _mm512_sub_ps(_mm512_cvtepi32_ps(_mm512_and_si512(_mm512_srl_epi32(v, _mm_cvtsi32_si128(4 * j)), low)), eight)); } }
    __m512 sc[16]; for (int k = 0; k < K; k++) sc[k] = _mm512_loadu_ps(s + (long)g * out + b + 16 * k);
    for (long t = 0; t < n; t++) { const float *xt = x + t * in + g * 128; float *yt = y + t * out + b; __m512 a[16];
      for (int k = 0; k < K; k++) a[k] = _mm512_setzero_ps();
      for (int j = 0; j < 128; j++) { __m512 v = _mm512_set1_ps(xt[j]); const float *w = buf + (long)j * 16 * K;
#pragma GCC unroll 16
        for (int k = 0; k < K; k++) a[k] = _mm512_fmadd_ps(v, _mm512_load_ps(w + 16 * k), a[k]); }
#pragma GCC unroll 16
      for (int k = 0; k < K; k++) _mm512_storeu_ps(yt + 16 * k, _mm512_fmadd_ps(a[k], sc[k], _mm512_loadu_ps(yt + 16 * k))); } }
}
void mul2(const int32_t *q, const float *s, int in, int out, const float *x, long n, float *y) {
  const int B = out % 192 == 0 ? 192 : 128;
#pragma omp parallel for schedule(dynamic) num_threads(4)
  for (int b = 0; b < out; b += B) { float buf[128 * 192] __attribute__((aligned(64)));
    if (B == 192) block(12, q, s, in, out, b, x, n, y, buf); else block(8, q, s, in, out, b, x, n, y, buf); }
}
// the whole matrix unpacked as bfloat16, inputs x outputs
void whole(const int32_t *q, const float *s, int in, int out, uint16_t *w) {
  const __m512i low = _mm512_set1_epi32(15); const __m512 eight = _mm512_set1_ps(8.f);
#pragma omp parallel for schedule(static) num_threads(4)
  for (int r = 0; r < in / 8; r++) { const int32_t *qr = q + (long)r * out; const float *sr = s + (long)(r / 16) * out;
    for (int o = 0; o < out; o += 16) { __m512i v = _mm512_loadu_si512(qr + o); __m512 k = _mm512_loadu_ps(sr + o);
      for (int j = 0; j < 8; j++) _mm256_storeu_si256((__m256i *)(w + (long)(r * 8 + j) * out + o), (__m256i)_mm512_cvtneps_pbh(_mm512_mul_ps(k, _mm512_sub_ps(_mm512_cvtepi32_ps(_mm512_and_si512(_mm512_srl_epi32(v, _mm_cvtsi32_si128(4 * j)), low)), eight)))); } }
}
