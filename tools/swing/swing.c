// NHR - Nahid Hasan Rayan
// swing.c: draws the golfer of the swing view: a body made of smooth shapes, posed by the same angles as core/lab.ts, lit by a low sun
// Build: gcc -O3 -march=native -ffast-math -o swing swing.c -lm -lpthread   Run: ./swing <first> <count> <width> <height> <samples> > frames.rgb
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <pthread.h>

typedef struct { float x, y, z; } V;
static inline V v(float x, float y, float z) { V a = {x, y, z}; return a; }
static inline V add(V a, V b) { return v(a.x + b.x, a.y + b.y, a.z + b.z); }
static inline V sub(V a, V b) { return v(a.x - b.x, a.y - b.y, a.z - b.z); }
static inline V mul(V a, float s) { return v(a.x * s, a.y * s, a.z * s); }
static inline float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static inline V cross(V a, V b) { return v(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); }
static inline float len(V a) { return sqrtf(dot(a, a)); }
static inline V norm(V a) { return mul(a, 1.f / (len(a) + 1e-9f)); }
static inline V mix(V a, V b, float t) { return add(mul(a, 1 - t), mul(b, t)); }
static inline float cl(float x, float a, float b) { return x < a ? a : x > b ? b : x; }
static inline float ss(float a, float b, float x) { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
#define RAD (float)(M_PI / 180)

// NHR: time, arms, wrists and the shift of the body, as in SWING
static const float KEY[][4] = {{0,-3,0,0},{.18,-3,0,0},{.4,42,18,-3},{.62,100,72,-5},{.84,146,92,-4},{.93,152,95,-1},{1.02,128,98,4},{1.09,74,90,7},{1.14,34,52,8},{1.18,-4,0,9},{1.23,-40,-22,10},{1.36,-98,-54,12},{1.6,-132,-84,14},{1.9,-138,-92,14}};
#define KEYS 14
// NHR: a smooth curve through the poses that never swings past one of them
static float key(float t, int c) {
  if (t <= KEY[0][0]) return KEY[0][c];
  if (t >= KEY[KEYS - 1][0]) return KEY[KEYS - 1][c];
  int i = 1; while (KEY[i][0] < t) i++;
  float d[4], m0, m1, h = KEY[i][0] - KEY[i - 1][0], u = (t - KEY[i - 1][0]) / h;
  #define SL(k) ((KEY[k][c] - KEY[k - 1][c]) / (KEY[k][0] - KEY[k - 1][0]))
  d[1] = SL(i); d[0] = i > 1 ? SL(i - 1) : 0; d[2] = i < KEYS - 1 ? SL(i + 1) : 0;
  m0 = d[0] * d[1] > 0 ? 2 * d[0] * d[1] / (d[0] + d[1]) : 0; m1 = d[1] * d[2] > 0 ? 2 * d[1] * d[2] / (d[1] + d[2]) : 0;
  float a = 2 * u * u * u - 3 * u * u + 1, b = u * u * u - 2 * u * u + u, e = -2 * u * u * u + 3 * u * u, f = u * u * u - u * u;
  return a * KEY[i - 1][c] + b * h * m0 + e * KEY[i][c] + f * h * m1;
}

typedef struct {
  V P, S, U, chestX, hipX, shL, shR, elL, elR, hand, tip, toe, hipL, hipR, knL, knR, anL, anR, tL, tR, head, face, neck, ball, grip, wL, wR; float t;
} Pose;

// NHR: the joint between two bones, bent towards the pole
static V joint(V a, V b, float l1, float l2, V pole) {
  V d = sub(b, a); float n = len(d); if (n > (l1 + l2) * .999f) { float k = n / ((l1 + l2) * .999f); l1 *= k; l2 *= k; }
  V u = mul(d, 1 / n); float x = (l1 * l1 - l2 * l2 + n * n) / (2 * n), h = sqrtf(fmaxf(0, l1 * l1 - x * x));
  V p = norm(sub(pole, mul(u, dot(pole, u)))); return add(add(a, mul(u, x)), mul(p, h));
}
#define ARM .57f
#define CLUB .97f
static Pose pose(float t) {
  Pose p; p.t = t; float th = key(t, 1), w = key(t, 2), sx = key(t, 3) / 100;
  float lead = key(t + .06f, 1);
  float turn = (th > 0 ? 92 * ss(0, 150, th) * 1.0f + 0 : -100 * ss(0, 135, -th)), hip = lead > 0 ? 44 * ss(0, 150, lead) : -88 * ss(-10, 125, -lead);
  float up = ss(20, 135, -th), tilt = 31 - 22 * up, side = 5 * ss(0, 60, 90 - fabsf(th)) + 0;
  p.P = v(sx * 1.05f, .93f + .035f * up, -.13f + .1f * up);
  p.U = norm(v(-sinf(side * RAD) * .7f - .10f * up, cosf(tilt * RAD), sinf(tilt * RAD)));
  p.S = add(p.P, mul(p.U, .49f));
  V X = v(1, 0, 0), UX = cross(p.U, X);
  p.chestX = add(mul(X, cosf(turn * RAD)), mul(UX, -sinf(turn * RAD)));
  p.hipX = v(cosf(hip * RAD), 0, sinf(hip * RAD));
  p.shL = add(p.S, mul(p.chestX, .185f)); p.shR = add(p.S, mul(p.chestX, -.185f));
  V S0 = v(sx * .55f, 1.345f, .115f);
  float phi = acosf(cl((S0.y - .035f) / (ARM + CLUB), 0, 1)); V D = v(0, -cosf(phi), sinf(phi));
  float a = th * RAD, c = (th + w) * RAD;
  V hub = mix(S0, p.S, ss(30, 120, fabsf(th)) * .8f);
  p.hand = add(hub, add(mul(X, -sinf(a) * ARM), mul(D, cosf(a) * ARM)));
  // NHR: arms fold a little across the chest at the top and at the finish
  p.hand = add(p.hand, mul(add(v(0, 0, 1), v(0, .1f, 0)), .10f * ss(90, 150, fabsf(th))));
  V sh = add(mul(X, -sinf(c)), mul(D, cosf(c)));
  p.tip = add(p.hand, mul(sh, CLUB)); p.grip = add(p.hand, mul(sh, -.10f));
  float roll = cl(th + w, -90, 90) * RAD; V N = norm(cross(X, D)), d = add(mul(X, -cosf(c)), mul(D, -sinf(c)));
  p.toe = add(mul(N, -cosf(roll)), mul(d, sinf(roll)));
  p.wL = add(p.hand, mul(sh, -.045f)); p.wR = add(p.hand, mul(sh, .035f));
  p.elL = joint(p.shL, p.wL, .30f, .29f, add(v(.5f, -.8f, 0), mul(p.U, -.3f)));
  p.elR = joint(p.shR, p.wR, .30f, .29f, add(v(-.5f, -.9f, -.1f), mul(p.U, -.3f)));
  p.hipL = add(p.P, mul(p.hipX, .098f)); p.hipR = add(p.P, mul(p.hipX, -.098f)); p.hipL.y -= .05f; p.hipR.y -= .05f;
  float heel = ss(35, 125, -lead);
  p.anL = v(.235f, .085f, -.03f); p.tL = v(.275f, .035f, .15f);
  p.anR = mix(v(-.215f, .085f, -.03f), v(-.13f, .215f, -.005f), heel); p.tR = mix(v(-.245f, .035f, .15f), v(-.165f, .04f, .13f), heel);
  p.knL = joint(p.hipL, p.anL, .425f, .415f, v(.15f + .25f * (hip > 0 ? -hip / 60 : 0), 0, 1)); p.knR = joint(p.hipR, p.anR, .425f, .415f, v(-.1f + .75f * heel, 0, 1));
  V still = v(-.035f, 1.60f, .285f), gone = add(p.S, add(mul(p.U, .245f), v(.01f, .015f, .03f)));
  p.head = mix(still, gone, ss(25, 120, -th)); p.neck = add(p.S, mul(p.U, .05f));
  p.face = norm(mix(v(.06f, -.62f, .78f), v(.93f, .02f, .34f), ss(35, 125, -th)));
  p.ball = v(.185f, .0215f, S0.z + (ARM + CLUB) * sinf(phi) + .012f);
  if (t > 1.18f) { float q = t - 1.18f; p.ball = add(p.ball, v(q * 42, q * 14, q * 1.5f)); }
  return p;
}

static inline float cap(V p, V a, V b, float r1, float r2) { V pa = sub(p, a), ba = sub(b, a); float h = cl(dot(pa, ba) / dot(ba, ba), 0, 1); return len(sub(pa, mul(ba, h))) - (r1 + (r2 - r1) * h); }
static inline float smin(float a, float b, float k) { float h = cl(.5f + .5f * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h); }
static inline float ball(V p, V c, float r) { return len(sub(p, c)) - r; }
static inline float ell(V q, V r) { V a = v(q.x / r.x, q.y / r.y, q.z / r.z), b = v(a.x / r.x, a.y / r.y, a.z / r.z); float k0 = len(a), k1 = len(b); return k0 * (k0 - 1) / (k1 + 1e-6f); }
enum { SKY, GRASS, SKIN, SHIRT, PANTS, SHOE, SOLE, CAP, BELT, GLOVE, SHAFT, HEAD, GRIP, BALL, HAIR };

// NHR: the nearest surface and what it is made of
static float map(const Pose *p, V q, int *m) {
  float d = q.y, e; *m = GRASS;
  #define PUT(x, id) { e = (x); if (e < d) { d = e; *m = id; } }
  V mid = v(p->P.x, 1.0f, .1f); float far = len(sub(q, mid)) - 1.02f;
  float cd = cap(q, p->hand, p->tip, .06f, .1f); if (cd < .12f) {
    PUT(cap(q, p->hand, p->tip, .0062f, .0045f), SHAFT); PUT(cap(q, p->grip, add(p->hand, mul(sub(p->tip, p->hand), .13f)), .0125f, .010f), GRIP);
    V heel = add(p->tip, mul(p->toe, -.012f)), toe = add(p->tip, mul(p->toe, .064f)); V down = norm(sub(p->tip, p->hand));
    float h = cap(q, heel, toe, .014f, .019f); h = smin(h, cap(q, add(heel, mul(down, .016f)), add(toe, mul(down, .010f)), .012f, .016f), .012f); PUT(h, HEAD);
  } else if (cd < d) { d = cd; *m = SHAFT; }
  PUT(ball(q, p->ball, .0215f), BALL);
  if (far > .25f) { if (far < d) { d = far; *m = SHIRT; } return d; }
  V U = p->U, cx = p->chestX, cz = cross(cx, U), hx = p->hipX, hz = cross(hx, v(0, 1, 0));
  // NHR: shirt: chest, belly and shoulders melt into each other; a few soft folds run across it
  V cc = add(p->S, mul(U, -.115f)); V r = sub(q, cc); V l = v(dot(r, cx), dot(r, U), dot(r, cz));
  float ch = ell(l, v(.175f, .205f, .122f));
  V bx = norm(mix(cx, hx, .6f)), bz = cross(bx, U), bc = add(p->P, mul(U, .13f)); r = sub(q, bc); V lb = v(dot(r, bx), dot(r, U), dot(r, bz));
  float be = ell(lb, v(.146f, .20f, .112f)); float shirt = smin(ch, be, .09f);
  shirt = smin(shirt, cap(q, add(p->S, mul(cx, -.125f)), add(p->S, mul(cx, .125f)), .062f, .062f), .07f);
  V eL = mix(p->shL, p->elL, .62f), eR = mix(p->shR, p->elR, .62f);
  shirt = smin(shirt, cap(q, p->shL, eL, .064f, .056f), .045f); shirt = smin(shirt, cap(q, p->shR, eR, .064f, .056f), .045f);
  shirt += .0032f * sinf(l.y * 34 + l.x * 22 + sinf(l.x * 17) * 1.4f) * ss(.03f, -.2f, l.y) + .0016f * sinf(q.y * 61 + q.x * 38);
  // NHR: collar
  V nk = sub(q, add(p->neck, mul(U, .012f))); float al = dot(nk, U); float rr = len(sub(nk, mul(U, al))); float col = sqrtf((rr - .063f) * (rr - .063f) + al * al * .45f) - .013f; shirt = smin(shirt, col, .014f);
  PUT(shirt * .9f, SHIRT);
  // NHR: trousers
  r = sub(q, add(p->P, v(0, -.02f, 0))); V lp = v(dot(r, hx), r.y, dot(r, hz)); float pe = ell(lp, v(.158f, .125f, .122f));
  float leg = smin(cap(q, p->hipL, p->knL, .088f, .062f), cap(q, p->knL, p->anL, .062f, .049f), .03f); leg = smin(leg, pe, .05f);
  float leg2 = smin(cap(q, p->hipR, p->knR, .088f, .062f), cap(q, p->knR, p->anR, .062f, .049f), .03f); leg = smin(leg, smin(leg2, pe, .05f), .012f);
  leg += .0028f * sinf(q.y * 47 + q.x * 30 + sinf(q.z * 40)) * ss(.75f, .15f, q.y); PUT(leg * .9f, PANTS);
  r = sub(q, add(p->P, mul(U, .055f))); V lw = v(dot(r, hx), dot(r, U), dot(r, hz)); float ring = ell(v(lw.x, 0, lw.z), v(.150f, 1, .116f)); float belt = sqrtf(fmaxf(ring, 0) * fmaxf(ring, 0) + powf(fmaxf(fabsf(lw.y) - .013f, 0), 2)) - .004f; PUT(belt * .8f, BELT);
  // NHR: shoes
  for (int s = 0; s < 2; s++) { V an = s ? p->anR : p->anL, to = s ? p->tR : p->tL; V he = add(an, v(0, -.045f, -.045f)); if (s) he = add(an, mul(norm(sub(an, to)), .02f)), he.y -= .035f; float f = cap(q, he, to, .040f, .036f); f = smin(f, cap(q, an, mix(he, to, .45f), .042f, .034f), .03f); f = fmaxf(f, -(q.y - .012f)); PUT(f, SHOE); V so = q; so.y += .0f; float sl = cap(so, v(he.x, he.y - .028f, he.z), v(to.x, to.y - .022f, to.z), .030f, .029f); PUT(fmaxf(sl, -(q.y - .001f)), SOLE); }
  // NHR: arms, hands, neck and head
  float arm = smin(cap(q, mix(p->shL, p->elL, .5f), p->elL, .046f, .038f), cap(q, p->elL, p->wL, .040f, .026f), .02f);
  arm = fminf(arm, smin(cap(q, mix(p->shR, p->elR, .5f), p->elR, .046f, .038f), cap(q, p->elR, p->wR, .040f, .026f), .02f)); PUT(arm, SKIN);
  V sh = norm(sub(p->tip, p->hand)); PUT(smin(cap(q, add(p->wL, mul(sh, -.02f)), add(p->wL, mul(sh, .035f)), .031f, .029f), cap(q, p->wL, mix(p->wL, p->elL, .2f), .028f, .029f), .02f), GLOVE);
  PUT(cap(q, add(p->wR, mul(sh, -.02f)), add(p->wR, mul(sh, .04f)), .032f, .028f), SKIN);
  V f = p->face, hu = norm(sub(v(0, 1, 0), mul(f, f.y))), hs = cross(hu, f); if (f.y < -.4f) hu = norm(sub(U, mul(f, dot(U, f)))), hs = cross(hu, f);
  r = sub(q, p->head); V h = v(dot(r, hs), dot(r, hu), dot(r, f));
  float hd = ell(sub(h, v(0, .015f, -.012f)), v(.077f, .100f, .096f)); hd = smin(hd, ell(sub(h, v(0, -.055f, .022f)), v(.054f, .062f, .062f)), .04f); hd = smin(hd, cap(h, v(0, .008f, .080f), v(0, -.020f, .100f), .009f, .0115f), .014f);
  hd = smin(hd, ell(sub(v(fabsf(h.x), h.y, h.z), v(.078f, -.006f, -.012f)), v(.010f, .028f, .018f)), .008f); hd = smin(hd, cap(q, p->neck, add(p->head, mul(hu, -.05f)), .054f, .050f), .03f); PUT(hd, SKIN);
  float hr = fmaxf(ell(sub(h, v(0, .012f, -.022f)), v(.082f, .100f, .096f)), h.z - .012f + (h.y > 0 ? 0 : h.y * -.2f)); PUT(fmaxf(hr, -.055f - h.y), HAIR);
  float cp = fmaxf(ell(sub(h, v(0, .030f, -.010f)), v(.088f, .098f, .105f)), .038f - h.y - .10f * h.z * .6f); float br = ell(sub(h, v(0, .046f - .5f * h.x * h.x * 6 + .0f, .105f)), v(.076f, .0085f, .078f)); cp = smin(cp, br * .75f, .010f); PUT(cp, CAP);
  return d;
}

static float hash(float x, float y) { float s = sinf(x * 127.1f + y * 311.7f) * 43758.547f; return s - floorf(s); }
static float noise(float x, float y) { float i = floorf(x), j = floorf(y), u = x - i, w = y - j; u = u * u * (3 - 2 * u); w = w * w * (3 - 2 * w); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - w) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * w; }
static float fbm(float x, float y) { return .5f * noise(x, y) + .25f * noise(x * 2.1f, y * 2.1f) + .125f * noise(x * 4.3f, y * 4.3f) + .0625f * noise(x * 8.7f, y * 8.7f); }
static V SUN;

// NHR: a soft morning behind the golfer: sky, haze and a line of trees out of focus
static V sky(V d) {
  float e = d.y; V c = mix(v(1.02f, .86f, .66f), v(.42f, .62f, .78f), ss(-.02f, .34f, e)); float s = fmaxf(0, dot(d, norm(v(-.55f, .16f, -1)))); c = add(c, mul(v(1, .72f, .40f), .55f * powf(s, 14) + .5f * powf(s, 90)));
  float a = d.x / -d.z; float h1 = .085f + .05f * fbm(a * 5 + 3, 1), h2 = .055f + .05f * fbm(a * 9 + 9, 7);
  V far = v(.33f, .44f, .45f), near = mix(v(.045f, .115f, .070f), v(.150f, .235f, .095f), ss(.3f, .75f, fbm(a * 26, e * 60)));
  c = mix(c, far, .75f * ss(h1 + .008f, h1 - .008f, e)); return mix(c, near, .92f * ss(h2 + .006f, h2 - .006f, e));
}
static float shadow(const Pose *p, V o, V d, float k) { float r = 1, t = .02f; int m; for (int i = 0; i < 40 && t < 3.2f; i++) { V q = add(o, mul(d, t)); if (q.y < 0) break; Pose const *z = p; float h; { h = map(z, q, &m); if (m == GRASS) h = fminf(h + 0, .25f); } if (m != GRASS || h < .02f) r = fminf(r, k * h / t); if (r < .01f) return 0; t += cl(h, .015f, .22f); } return cl(r, 0, 1); }

static V colour(const Pose *p, V o, V d) {
  float t = 0; int m = SKY; V q = o; int hit = 0;
  // NHR: start near the golfer
  t = fmaxf(0, dot(sub(v(0, 1.1f, .1f), o), d) - 1.95f);
  float tg = d.y < 0 ? -o.y / d.y : 1e9f; if (tg < t) { t = tg; }
  for (int i = 0; i < 110; i++) { q = add(o, mul(d, t)); float h = map(p, q, &m); if (h < .0008f + .00012f * t) { hit = 1; break; } t += h * .92f; if (t > 60) break; if (m == GRASS && d.y < 0 && t > tg) { t = tg; } }
  if (!hit && d.y < 0 && t > 20) { hit = 1; m = GRASS; t = tg; q = add(o, mul(d, t)); }
  if (!hit) return sky(d);
  V n; if (m == GRASS) n = v(0, 1, 0); else { int z; float e = .0012f; n = norm(v(map(p, add(q, v(e, 0, 0)), &z) - map(p, sub(q, v(e, 0, 0)), &z), map(p, add(q, v(0, e, 0)), &z) - map(p, sub(q, v(0, e, 0)), &z), map(p, add(q, v(0, 0, e)), &z) - map(p, sub(q, v(0, 0, e)), &z))); }
  V a = v(.5f, .5f, .5f); float spec = .04f, gl = 18;
  switch (m) {
    case GRASS: { float g = fbm(q.x * 9, q.z * 6), fine = noise(q.x * 95, q.z * 38), st = ss(-.12f, .12f, sinf(q.z * 1.7f + .4f)); a = mix(v(.050f, .150f, .040f), v(.115f, .255f, .070f), .25f + .5f * g + .28f * fine); a = mul(a, .90f + .16f * st); n = norm(v((noise(q.x * 60, q.z * 30) - .5f) * .35f, 1, (noise(q.x * 60 + 9, q.z * 30) - .5f) * .35f)); spec = .02f; break; }
    case SKIN: a = v(.62f, .37f, .245f); spec = .10f; gl = 14; break;
    case SHIRT: a = v(.022f, .20f, .145f); spec = .05f; gl = 8; break;
    case PANTS: a = v(.060f, .070f, .095f); spec = .03f; gl = 6; break;
    case SHOE: a = v(.82f, .82f, .80f); spec = .14f; gl = 30; break;
    case SOLE: a = v(.10f, .11f, .12f); break;
    case CAP: a = v(.86f, .86f, .84f); spec = .05f; gl = 9; break;
    case BELT: a = v(.05f, .035f, .025f); spec = .25f; gl = 40; break;
    case GLOVE: a = v(.88f, .88f, .87f); spec = .08f; break;
    case SHAFT: a = v(.42f, .44f, .46f); spec = 1.1f; gl = 60; break;
    case HEAD: a = v(.36f, .38f, .40f); spec = 1.3f; gl = 45; break;
    case GRIP: a = v(.03f, .03f, .035f); break;
    case BALL: a = v(.93f, .93f, .93f); spec = .3f; gl = 50; break;
    case HAIR: a = v(.035f, .025f, .02f); spec = .12f; break;
  }
  float ao = 1; if (m == GRASS) { if (fabsf(q.x) < 1.2f && fabsf(q.z) < 1.4f) { int z; float s = 0, w = 1; for (int i = 1; i < 5; i++) { float h = .045f * i; V u = add(q, v(0, h, 0)); float g = u.y; float x = map(p, u, &z); s += w * fmaxf(0, g - x); w *= .75f; } ao = cl(1 - 2.6f * s, .28f, 1); } }
  else { int z; float s = 0, w = 1; for (int i = 1; i < 5; i++) { float h = .028f * i; s += w * (h - map(p, add(q, mul(n, h)), &z)); w *= .7f; } ao = cl(1 - 3.4f * s, .22f, 1); }
  float nl = fmaxf(0, dot(n, SUN)), sh = nl > 0 && t < 22 ? shadow(p, add(q, mul(n, .006f)), SUN, 13) : 1;
  V hv = norm(sub(SUN, d)); float sp = spec * powf(fmaxf(0, dot(n, hv)), gl) * sh * 2.2f, fr = powf(1 - fmaxf(0, -dot(n, d)), 4);
  V light = add(add(mul(v(2.35f, 1.95f, 1.45f), nl * sh), mul(v(.50f, .62f, .74f), ao * (.62f + .38f * n.y))), mul(v(.24f, .30f, .16f), ao * fmaxf(0, -n.y * .6f + .2f)));
  // NHR: light from behind along the edges, and a little of the camera's side so the face can be read
  light = add(light, mul(v(.42f, .40f, .36f), ao * fmaxf(0, dot(n, norm(v(.3f, .35f, 1)))) * .9f));
  V c = v(a.x * light.x, a.y * light.y, a.z * light.z); c = add(c, mul(v(1, .92f, .78f), sp + (m == GRASS ? 0 : fr * .22f * ao)));
  if (m == SKIN) c = add(c, mul(v(.12f, .035f, .015f), (1 - nl) * ao * .5f));
  float fog = m == GRASS ? 1 - expf(-fmaxf(0, t - 10) * .022f) : 0; return mix(c, v(.62f, .62f, .42f), fog * .7f);
}

typedef struct { int W, H, N, y0, y1; float t, dt; float *out; } Job;
static V EYE = {.06f, 1.35f, 9.2f}, AT = {.03f, 1.175f, .1f};
#define FOV .1475f
static void *work(void *x) {
  Job *j = x; V f = norm(sub(AT, EYE)), r = norm(cross(f, v(0, 1, 0))), u = cross(r, f); Pose ps[32]; for (int s = 0; s < j->N; s++) ps[s] = pose(j->t + j->dt * ((s + .5f) / j->N - .5f));
  for (int y = j->y0; y < j->y1; y++) for (int i = 0; i < j->W; i++) {
    V c = v(0, 0, 0);
    for (int s = 0; s < j->N; s++) { float jx = hash(i * 1.3f + s * 7.1f, y * 2.7f), jy = hash(i * 3.1f, y * 1.9f + s * 5.3f); float px = ((i + ((s & 3) + jx) / 4) / j->W - .5f) * 2 * FOV * j->W / j->H, py = (.5f - (y + ((s >> 2 & 3) + jy) / 4) / j->H) * 2 * FOV; V k = colour(&ps[(s * 7) % j->N], EYE, norm(add(f, add(mul(r, px), mul(u, py))))); c = add(c, v(k.x / (1 + k.x * .25f), k.y / (1 + k.y * .25f), k.z / (1 + k.z * .25f))); }
    float *o = j->out + (y * j->W + i) * 3; o[0] = c.x / j->N; o[1] = c.y / j->N; o[2] = c.z / j->N;
  }
  return 0;
}

// NHR: moments of the frames: close together where the club is quick
int times(float *o) { int n = 0; for (float t = .16f; t < .90f; t += .0465f) o[n++] = t; for (float t = .905f; t < .99f; t += .024f) o[n++] = t; for (float t = 1.0f; t < 1.27f; t += .0166f) o[n++] = t; for (float t = 1.28f; t < 1.56f; t += .042f) o[n++] = t; o[n++] = 1.62f; o[n++] = 1.72f; o[n++] = 1.88f; return n; }

int main(int argc, char **argv) {
  float ts[200]; int n = times(ts); SUN = norm(v(-.62f, .62f, .42f));
  if (argc < 6) { // NHR: without arguments: the times, and where the club head is on the picture at equal steps of time
    V f = norm(sub(AT, EYE)), r = norm(cross(f, v(0, 1, 0))), u = cross(r, f); printf("{\"at\":["); for (int i = 0; i < n; i++) printf("%s%.4f", i ? "," : "", ts[i]); printf("],\"head\":[");
    int k = 0; for (float t = .2f; t < 1.7f; t += .022f) { V q = sub(add(pose(t).tip, mul(pose(t).toe, .03f)), EYE); float z = dot(q, f); printf("%s[%.4f,%.4f,%.3f]", k++ ? "," : "", .5f + dot(q, r) / z / (2 * FOV) * (300.f / 380), .5f - dot(q, u) / z / (2 * FOV), t); } printf("]}\n"); return 0; }
  int a = atoi(argv[1]), c = atoi(argv[2]), W = atoi(argv[3]), H = atoi(argv[4]), N = atoi(argv[5]); float *o = malloc(W * H * 12); unsigned char *b = malloc(W * H * 3);
  for (int i = a; i < a + c && i < n; i++) {
    float dt = i + 1 < n ? ts[i + 1] - ts[i] : .01f; pthread_t th[2]; Job j[2]; for (int k = 0; k < 2; k++) { j[k] = (Job){W, H, N, H * k / 2, H * (k + 1) / 2, ts[i], dt * .55f, o}; pthread_create(&th[k], 0, work, &j[k]); } for (int k = 0; k < 2; k++) pthread_join(th[k], 0);
    for (int k = 0; k < W * H * 3; k++) b[k] = (unsigned char)(cl(ss(-.10f, 1.04f, powf(cl(o[k] * .98f, 0, 1), 1 / 2.2f)) * 1.0f, 0, 1) * 255 + .5f); fwrite(b, 1, W * H * 3, stdout); fflush(stdout); fprintf(stderr, "%d/%d\n", i + 1, n);
  }
  return 0;
}
