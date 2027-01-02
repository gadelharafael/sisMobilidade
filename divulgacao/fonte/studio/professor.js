// O Professor: personagem inventado (não é o retrato de ninguém), em 3D, calculado na placa de vídeo
// com WebGL2. As formas são "campos de distância": cabeça, nariz, olhos, pálpebras, boca, cabelo com
// topete, óculos redondos, agasalho, apito, braços e mãos, com luz, sombra e pele pintada.
//
// boneco(g, estado) desenha no canvas 2D com o centro do rosto em (0, 0) e a cabeça com uns 400 de
// largura. Gestos: 'aceno' (mão aberta) ou 'explica' (mão aberta, palma para cima). Nunca um dedo
// sozinho esticado.

/** Unidades do desenho 2D por unidade do mundo 3D. */
const ESCALA = 250
/** A câmera: de frente, a esta distância do rosto. */
const DIST = 8
/** Onde o personagem cabe, em unidades do desenho: [esquerda, topo, direita, base]. */
const LIMITES = [-690, -420, 690, 1130]

const VERTICE = `#version 300 es
void main() {
  gl_Position = vec4(vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2.0 - 1.0, 0.0, 1.0);
}`

const PINTURA = `#version 300 es
precision highp float;
precision highp int;

uniform vec4 uRegiao;
uniform vec2 uTam;
uniform float uPx;
uniform int uPassos;
uniform mat3 uCab;
uniform float uBoca, uLargura, uPiscada, uSobrancelha, uOculos, uSorriso;
uniform vec3 uOlhar;
uniform int uBraco;
uniform vec3 uOmbro, uCotovelo, uPulso;
uniform mat3 uMao;
uniform float uAbre;
uniform int uSelfie;
uniform int uSemOculos;
uniform sampler2D uAncora;

out vec4 saida;

const float D = 8.0;
const vec3 PIVO = vec3(0.0, -0.75, -0.05);
const vec3 LUZ = normalize(vec3(0.48, 0.56, 0.68));
const float BOCA_Y = -0.49;

float acaso(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.zyx + 31.32);
  return fract((p.x + p.y) * p.z);
}
float ruido(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(acaso(i), acaso(i + vec3(1, 0, 0)), f.x), mix(acaso(i + vec3(0, 1, 0)), acaso(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(acaso(i + vec3(0, 0, 1)), acaso(i + vec3(1, 0, 1)), f.x), mix(acaso(i + vec3(0, 1, 1)), acaso(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}

float esfera(vec3 p, float r) { return length(p) - r; }
float elips(vec3 p, vec3 r) {
  float k0 = length(p / r);
  float k1 = length(p / (r * r));
  return k0 * (k0 - 1.0) / max(k1, 1e-4);
}
float capsula(vec3 p, vec3 a, vec3 b, float r) {
  vec3 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)) - r;
}
float cone(vec3 p, vec3 a, vec3 b, float ra, float rb) {
  vec3 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h) - mix(ra, rb, h);
}
float caixa(vec3 p, vec3 b, float r) {
  vec3 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
}
float uniao(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}
float corta(float a, float b, float k) { return -uniao(-a, -b, k); }

// Sorrindo, os cantos da boca sobem.
float canto(float x) { float v = x / 0.21; return uSorriso * 0.052 * min(v * v, 1.7); }
vec3 bocaC() { return vec3(0.0, BOCA_Y - uBoca * 0.038, 0.80); }
vec3 bocaR() { return vec3(0.15 * uLargura + 0.035 * uSorriso, 0.007 + uBoca * 0.095 + uSorriso * 0.013, 0.2); }

vec3 paraCabeca(vec3 p) { return uCab * (p - PIVO) + PIVO; }

vec2 cabeca(vec3 p) {
  vec3 s = vec3(abs(p.x), p.y, p.z);
  // O queixo desce quando a boca abre.
  float desce = uBoca * 0.055 * smoothstep(BOCA_Y + 0.03, BOCA_Y - 0.16, p.y) * smoothstep(0.0, 0.4, p.z);
  vec3 pq = vec3(p.x, p.y + desce, p.z);
  vec3 sq = vec3(abs(pq.x), pq.y, pq.z);

  float d = elips(p - vec3(0.0, 0.17, -0.08), vec3(0.80, 0.87, 0.85));
  d = uniao(d, elips(pq - vec3(0.0, -0.20, 0.09), vec3(0.68, 0.66, 0.70)), 0.3);
  d = uniao(d, elips(sq - vec3(0.32, -0.47, 0.18), vec3(0.24, 0.21, 0.32)), 0.28);
  d = uniao(d, elips(pq - vec3(0.0, -0.70, 0.47), vec3(0.25, 0.17, 0.22)), 0.24);
  d = uniao(d, elips(s - vec3(0.39, -0.11, 0.52), vec3(0.21, 0.17, 0.18)), 0.3);
  d = uniao(d, capsula(vec3(s.x, p.y, p.z + 0.24 * s.x * s.x), vec3(0.0, 0.32, 0.73), vec3(0.50, 0.30, 0.73), 0.06), 0.2);
  // Órbitas.
  d = corta(d, -elips(s - vec3(0.30, 0.11, 0.885), vec3(0.24, 0.14, 0.23)), 0.09);
  // Nariz.
  float nz = cone(p, vec3(0.0, 0.18, 0.72), vec3(0.0, -0.18, 0.915), 0.06, 0.1);
  nz = uniao(nz, esfera(s - vec3(0.098, -0.21, 0.825), 0.07), 0.055);
  d = uniao(d, nz, 0.085);
  d = corta(d, -elips(s - vec3(0.057, -0.29, 0.87), vec3(0.038, 0.025, 0.05)), 0.03);
  // Lábios e boca.
  vec3 pb = vec3(p.x, p.y - canto(p.x), p.z);
  vec3 sb = vec3(abs(pb.x), pb.y, pb.z);
  vec3 bc = bocaC(), br = bocaR();
  float ls = cone(sb, vec3(0.0, bc.y + br.y + 0.016, 0.765), vec3(br.x + 0.02, bc.y + 0.002, 0.68), 0.033, 0.01);
  float li = cone(sb, vec3(0.0, bc.y - br.y - 0.028, 0.755), vec3(br.x + 0.01, bc.y - 0.006, 0.68), 0.045, 0.01);
  d = uniao(d, min(ls, li), 0.04);
  d = corta(d, -elips(pb - bc, br), 0.014);
  vec2 r = vec2(d, 1.0);

  // Olhos e pálpebras (a abertura fecha na piscada).
  vec3 o = s - vec3(0.30, 0.11, 0.57);
  float x = o.x / 0.155;
  float arco = max(1.0 - x * x, -0.4);
  float cima = mix(-0.04, 0.068 + uSobrancelha * 0.016, 1.0 - uPiscada) * arco;
  float baixo = -0.052 * arco;
  float vao = max(o.y - cima, baixo - o.y);
  float palpebra = max(max(length(o) - 0.195, -vao), -o.z);
  r.x = uniao(r.x, palpebra, 0.035);
  float olho = length(o) - 0.177;
  if (olho < r.x) r = vec2(olho, 2.0);

  // Orelhas.
  vec3 oe = s - vec3(0.815, 0.0, -0.05);
  float orelha = elips(oe, vec3(0.09, 0.2, 0.13));
  orelha = corta(orelha, -elips(oe - vec3(0.065, -0.01, 0.05), vec3(0.055, 0.12, 0.08)), 0.03);
  r.x = uniao(r.x, orelha, 0.03);

  // Cabelo cheio, com entradas e um topete jogado para o lado.
  float massa = elips(p - vec3(0.0, 0.2, -0.1), vec3(0.845, 0.915, 0.905));
  massa = uniao(massa, elips(p - vec3(0.05, 0.84, 0.04), vec3(0.66, 0.34, 0.68)), 0.22);
  massa = uniao(massa, capsula(p, vec3(-0.26, 0.90, 0.47), vec3(0.28, 1.07, 0.38), 0.17), 0.18);
  massa = uniao(massa, elips(p - vec3(0.27, 1.05, 0.2), vec3(0.37, 0.21, 0.36)), 0.16);
  float entradas = 0.11 * smoothstep(0.22, 0.46, s.x) * smoothstep(0.78, 0.62, s.x);
  float frente = 0.655 + entradas - 0.52 * smoothstep(0.56, 0.80, s.x);
  // Fios irregulares na linha do cabelo.
  float linha = mix(-0.14, frente, smoothstep(-0.14, 0.40, p.z))
    + (ruido(vec3(p.x * 17.0, 2.0, p.z * 9.0)) - 0.5) * 0.085 + 0.018 * sin(p.x * 9.0 + 1.2);
  float cab = corta(massa, linha - p.y, 0.05);
  cab = corta(cab, -elips(s - vec3(0.85, -0.03, -0.03), vec3(0.16, 0.24, 0.18)), 0.03);
  if (cab < r.x + 0.04) {
    cab += (ruido(vec3(p.x * 30.0 - p.y * 16.0, p.y * 26.0, p.z * 9.0)) - 0.5) * 0.017
      + (ruido(p * 7.0) - 0.5) * 0.045 * smoothstep(0.6, 0.9, p.y);
    if (cab < r.x) r = vec2(cab, 4.0);
  }

  // Óculos redondos; com uOculos escorregam para a ponta do nariz.
  vec3 gc = vec3(0.30, 0.095 - 0.115 * uOculos, 0.905 + 0.05 * uOculos);
  vec3 g = s - gc;
  float aro = length(vec2(length(g.xy) - 0.182, g.z + 0.12 * g.x * g.x)) - 0.017;
  aro = min(aro, capsula(s, vec3(0.0, gc.y + 0.07, gc.z + 0.035), vec3(gc.x - 0.168, gc.y + 0.065, gc.z), 0.014));
  aro = min(aro, capsula(s, vec3(gc.x + 0.178, gc.y + 0.045, gc.z - 0.02), vec3(0.845, 0.12, 0.30), 0.013));
  aro = min(aro, capsula(s, vec3(0.845, 0.12, 0.30), vec3(0.87, 0.11, -0.04), 0.013));
  if (uSemOculos == 0 && aro < r.x) r = vec2(aro, 8.0);
  return r;
}

vec2 corpo(vec3 p) {
  vec3 s = vec3(abs(p.x), p.y, p.z);
  vec2 r = vec2(cone(p, vec3(0.0, -0.45, -0.12), vec3(0.0, -1.3, -0.16), 0.45, 0.52), 11.0);
  float tronco = elips(p - vec3(0.0, -2.75, -0.2), vec3(1.32, 1.52, 0.68));
  tronco = uniao(tronco, capsula(p, vec3(-1.14, -1.74, -0.18), vec3(1.14, -1.74, -0.18), 0.41), 0.4);
  tronco = uniao(tronco, cone(s, vec3(0.0, -1.38, -0.2), vec3(1.08, -1.66, -0.2), 0.34, 0.28), 0.3);
  if (tronco < r.x) r = vec2(tronco, 9.0);
  // Gola alta do agasalho, aberta na frente.
  vec3 c = p - vec3(0.0, -1.31, -0.13);
  float gola = max(abs(length(vec2(c.x, c.z * 1.05)) - 0.50) - 0.036, abs(c.y + 0.10 * c.z) - 0.13);
  if (c.z > 0.0) gola = max(gola, -(abs(p.x) - max(0.0, p.y + 1.55) * 0.95 - 0.04));
  if (gola < r.x) r = vec2(gola, 10.0);
  // Apito.
  float apito = min(capsula(p, vec3(-0.11, -2.05, 0.49), vec3(0.06, -2.05, 0.49), 0.105),
    capsula(p, vec3(0.04, -1.995, 0.49), vec3(0.25, -1.945, 0.48), 0.052));
  if (apito < r.x) r = vec2(apito, 12.0);
  return r;
}

// A mão, com o punho na origem, os dedos para +y e a palma para +z (o polegar fica em -x).
float mao(vec3 h) {
  h /= 1.14;
  float a = uAbre;
  float d = caixa(h - vec3(0.0, 0.17, 0.0), vec3(0.165, 0.17, 0.062), 0.06);
  d = uniao(d, cone(h, vec3(-0.118, 0.28, 0.0), vec3(-0.118 - 0.08 * a, 0.53, 0.012), 0.05, 0.041), 0.032);
  d = uniao(d, cone(h, vec3(-0.04, 0.31, 0.0), vec3(-0.04 - 0.028 * a, 0.61, 0.014), 0.052, 0.042), 0.032);
  d = uniao(d, cone(h, vec3(0.042, 0.31, 0.0), vec3(0.042 + 0.028 * a, 0.62, 0.014), 0.052, 0.042), 0.032);
  d = uniao(d, cone(h, vec3(0.12, 0.28, 0.0), vec3(0.12 + 0.085 * a, 0.55, 0.012), 0.048, 0.04), 0.032);
  d = uniao(d, cone(h, vec3(-0.12, 0.05, 0.02), mix(vec3(-0.175, 0.32, 0.04), vec3(-0.335, 0.25, 0.05), a), 0.072, 0.045), 0.05);
  return d * 1.14;
}

// Manga comprida do agasalho, com punho; dali em diante, pele.
vec2 braco(vec3 p, vec3 ombro, vec3 cotovelo, vec3 punho) {
  vec2 r = vec2(min(cone(p, ombro, cotovelo, 0.36, 0.24), cone(p, cotovelo, mix(cotovelo, punho, 0.9), 0.24, 0.165)), 9.0);
  float barra = cone(p, mix(cotovelo, punho, 0.84), mix(cotovelo, punho, 0.92), 0.178, 0.172);
  if (barra < r.x) r = vec2(barra, 10.0);
  float pele = cone(p, mix(cotovelo, punho, 0.9), punho, 0.132, 0.13);
  if (pele < r.x) r = vec2(pele, 11.0);
  return r;
}

vec2 mapa(vec3 p) {
  vec2 r;
  float longeCabeca = length(p - vec3(0.0, 0.2, 0.15)) - 1.6;
  if (longeCabeca < 0.42) r = cabeca(paraCabeca(p));
  else r = vec2(longeCabeca, 1.0);

  vec3 q = abs(p - vec3(0.0, -2.75, -0.15)) - vec3(1.65, 2.2, 0.9);
  float longeCorpo = max(q.x, max(q.y, q.z));
  if (longeCorpo < 0.42) {
    vec2 c = corpo(p);
    if (c.x < r.x) r = c;
  } else r.x = min(r.x, longeCorpo);

  // O braço do gesto, ou o braço parado, de cada lado.
  for (int i = 0; i < 2; i++) {
    int lado = i == 0 ? -1 : 1;
    float l = float(lado);
    vec2 b;
    if (uBraco == lado) b = braco(p, uOmbro, uCotovelo, uPulso);
    else if (lado == -1 && uSelfie == 1) b = braco(p, vec3(-1.26, -1.78, -0.18), vec3(-2.05, -2.7, 0.5), vec3(-2.45, -3.45, 1.45));
    else b = braco(p, vec3(1.26 * l, -1.78, -0.18), vec3(1.66 * l, -2.95, 0.0), vec3(1.6 * l, -3.95, 0.3));
    if (b.x < r.x) r = b;
  }
  if (uBraco != 0) {
    float longeMao = length(p - uPulso) - 0.95;
    if (longeMao < 0.42) {
      float m = mao(uMao * (p - uPulso));
      r.x = uniao(r.x, m, 0.07);
      if (m < r.x + 0.02) r.y = 11.0;
    } else r.x = min(r.x, longeMao);
  }
  return r;
}

vec3 linear(vec3 c) { return pow(c, vec3(2.2)); }

float ateSegmento(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
}

// A cor do rosto: pele, rubor, sobrancelhas, rugas, barba por fazer, cílios, lábios e boca.
vec3 rosto(vec3 h, out float brilho, out float forca) {
  vec3 s = vec3(abs(h.x), h.y, h.z);
  brilho = 22.0;
  forca = 0.14;
  vec3 c = vec3(0.745, 0.515, 0.38);
  c *= 0.95 + 0.1 * ruido(h * 22.0);
  c *= 0.975 + 0.05 * ruido(h * 75.0);
  float rubor = 0.55 * smoothstep(0.2, 0.0, length(h - vec3(0.0, -0.2, 0.98)))
    + 0.4 * smoothstep(0.3, 0.0, length(s - vec3(0.45, -0.14, 0.66)))
    + 0.5 * smoothstep(0.16, 0.04, length(s - vec3(0.86, 0.02, 0.0)));
  c = mix(c, vec3(0.74, 0.36, 0.3), clamp(rubor, 0.0, 0.6));
  // Costeletas.
  float costeleta = smoothstep(0.64, 0.70, s.x) * smoothstep(0.02, 0.16, h.y) * smoothstep(0.40, 0.28, h.z) * smoothstep(0.0, 0.1, h.z);
  c = mix(c, vec3(0.2, 0.14, 0.11) * (0.8 + 0.4 * ruido(vec3(h.x * 55.0, h.y * 14.0, h.z * 55.0))), costeleta * 0.85);

  if (h.z > 0.15) {
    // Marcas de expressão de quem ri muito.
    float ruga = 0.22 * smoothstep(0.022, 0.0, ateSegmento(s.xy, vec2(0.14, -0.235), vec2(0.3, -0.48)));
    float testa = smoothstep(0.4, 0.2, s.x);
    ruga += 0.12 * testa * smoothstep(0.011, 0.0, abs(h.y - 0.455 - 0.06 * h.x * h.x));
    ruga += 0.1 * testa * smoothstep(0.01, 0.0, abs(h.y - 0.535 - 0.05 * h.x * h.x));
    ruga += 0.16 * smoothstep(0.011, 0.0, ateSegmento(s.xy, vec2(0.47, 0.135), vec2(0.57, 0.175)));
    ruga += 0.16 * smoothstep(0.011, 0.0, ateSegmento(s.xy, vec2(0.47, 0.095), vec2(0.565, 0.06)));
    c *= 1.0 - ruga * 0.5;

    // Barba por fazer.
    float barba = smoothstep(-0.27, -0.45, h.y) * smoothstep(-0.05, 0.3, h.z);
    barba = max(barba, 0.7 * smoothstep(0.55, 0.66, s.x) * smoothstep(0.0, -0.22, h.y));
    c = mix(c, vec3(0.34, 0.23, 0.19), barba * (0.16 + 0.22 * smoothstep(0.45, 0.8, ruido(h * 120.0))));

    // Cílios na beira das pálpebras.
    vec3 o = s - vec3(0.30, 0.11, 0.57);
    if (length(o) < 0.23 && o.z > 0.0) {
      float x = o.x / 0.155;
      float arco = max(1.0 - x * x, -0.4);
      float cima = mix(-0.04, 0.068 + uSobrancelha * 0.016, 1.0 - uPiscada) * arco;
      c = mix(c, vec3(0.16, 0.1, 0.08), 0.9 * smoothstep(0.017, 0.006, abs(o.y - cima - 0.006)) * step(abs(x), 1.05));
      c = mix(c, vec3(0.36, 0.23, 0.18), 0.6 * smoothstep(0.012, 0.004, abs(o.y + 0.055 * arco)) * step(abs(x), 0.95));
      c *= 1.0 - 0.14 * smoothstep(0.012, 0.0, abs(o.y - cima - 0.05)) * step(abs(x), 0.9);
    }

    // Sobrancelhas, fio a fio.
    if (h.z > 0.4) {
      float t = clamp((s.x - 0.11) / 0.40, 0.0, 1.0);
      float y = 0.318 + uSobrancelha * (0.085 - 0.03 * t) + 0.062 * sin(t * 2.45) - 0.012 * t;
      float dist = max(abs(h.y - y) - mix(0.056, 0.022, t), max(0.105 - s.x, s.x - 0.53));
      float fio = ruido(vec3(s.x * 62.0 - h.y * 60.0, h.y * 16.0 + s.x * 14.0, 3.0));
      vec3 cor = mix(vec3(0.13, 0.085, 0.062), vec3(0.31, 0.21, 0.15), smoothstep(0.55, 0.85, fio));
      c = mix(c, cor, 0.92 * smoothstep(0.018, -0.016, dist + (fio - 0.5) * 0.022));
    }
  }

  if (h.z > 0.5 && abs(h.y - BOCA_Y) < 0.28 && s.x < 0.32) {
    vec3 pb = vec3(h.x, h.y - canto(h.x), h.z);
    vec3 bc = bocaC(), br = bocaR();
    if (elips(pb - bc, br) < 0.02 && h.z < 0.83) {
      // Dentro da boca: dentes em cima, língua embaixo.
      float yr = (pb.y - bc.y) / br.y;
      c = vec3(0.27, 0.085, 0.075);
      if (yr > 0.12 && abs(h.x) < br.x * 0.86) {
        c = vec3(0.89, 0.86, 0.8) * (1.0 - 0.22 * smoothstep(0.006, 0.0, abs(fract(h.x / 0.044) - 0.5) * 0.044 - 0.019));
        c *= 0.9 + 0.1 * smoothstep(1.0, 0.4, yr);
        forca = 0.6;
      } else if (yr < -0.42) c = vec3(0.6, 0.23, 0.21) * (0.8 + 0.2 * smoothstep(0.0, 0.08, abs(h.x)));
      brilho = 40.0;
      forca = max(forca, 0.2);
    } else {
      float ex = clamp(abs(pb.x) / (br.x + 0.035), 0.0, 1.0);
      float curva = br.y * sqrt(max(1.0 - pow(min(abs(pb.x) / br.x, 1.0), 2.0), 0.0));
      float cimaL = 0.046 * (1.0 - ex * ex) * (0.82 + 0.18 * smoothstep(0.0, 0.28, ex));
      float baixoL = 0.066 * (1.0 - ex * ex);
      float dist = max(max(pb.y - (bc.y + curva + cimaL), (bc.y - curva - baixoL) - pb.y), abs(pb.x) - br.x - 0.035);
      float labio = smoothstep(0.009, -0.007, dist);
      vec3 cor = vec3(0.67, 0.40, 0.355) * (0.95 + 0.1 * ruido(vec3(h.x * 70.0, h.y * 16.0, 0.0)));
      if (pb.y > bc.y) cor *= 0.86;
      c = mix(c, cor, labio);
      // A linha entre os lábios quando a boca está fechada.
      c *= 1.0 - 0.45 * smoothstep(0.012, 0.0, abs(pb.y - bc.y)) * step(abs(pb.x), br.x + 0.02);
      brilho = mix(brilho, 34.0, labio);
      forca = mix(forca, 0.28, labio);
    }
  }
  return c;
}

vec3 olhos(vec3 h) {
  vec3 centro = vec3(0.30 * sign(h.x), 0.11, 0.57);
  vec3 dir = normalize(h - centro);
  float ang = acos(clamp(dot(dir, normalize(uOlhar - centro)), -1.0, 1.0));
  vec3 c = vec3(0.9, 0.87, 0.84) * (1.0 - 0.22 * smoothstep(0.45, 1.1, ang));
  c = mix(c, vec3(0.78, 0.52, 0.48), 0.45 * smoothstep(0.6, 1.0, ang));
  vec3 iris = mix(vec3(0.17, 0.09, 0.045), vec3(0.47, 0.28, 0.13), smoothstep(0.14, 0.32, ang));
  iris *= 0.8 + 0.4 * ruido(dir * 46.0);
  iris = mix(iris, vec3(0.09, 0.055, 0.035), smoothstep(0.31, 0.385, ang));
  c = mix(c, iris, smoothstep(0.40, 0.37, ang));
  c = mix(c, vec3(0.03, 0.02, 0.015), smoothstep(0.17, 0.145, ang));
  // A pálpebra de cima faz sombra no olho.
  c *= 1.0 - 0.34 * smoothstep(-0.005, 0.075, h.y - centro.y);
  return c;
}

void main() {
  vec2 f = gl_FragCoord.xy / uTam;
  vec2 uv = vec2(mix(uRegiao.x, uRegiao.z, f.x), mix(uRegiao.w, uRegiao.y, f.y));
  vec3 ro = vec3(0.0, 0.0, D);
  vec3 rd = normalize(vec3(uv.x / 250.0, -uv.y / 250.0, 0.0) - ro);
  vec3 inv = 1.0 / rd;
  vec3 t0 = (vec3(-2.75, -4.55, -1.3) - ro) * inv, t1 = (vec3(2.75, 1.55, 2.4) - ro) * inv;
  vec3 menor = min(t0, t1), maior = max(t0, t1);
  float t = max(max(menor.x, menor.y), max(menor.z, 0.0));
  float tFim = min(maior.x, min(maior.y, maior.z));
  if (tFim <= t) {
    saida = vec4(0.0);
    return;
  }

  // Um laço só (marcha, normal, oclusão e sombra): assim a forma é compilada uma vez.
  const vec3 E[4] = vec3[4](vec3(1, -1, -1), vec3(-1, -1, 1), vec3(-1, 1, -1), vec3(1, 1, 1));
  int fase = 0, k = 0;
  vec3 q = ro + rd * t, alvo = vec3(0.0), n = vec3(0.0);
  float mat = 0.0, alfa = 1.0, perto = 9.0, tPerto = 0.0, matPerto = 0.0;
  float oc = 0.0, peso = 1.0, sombra = 1.0, st = 0.0;
  bool achou = false;

  for (int i = 0; i < uPassos; i++) {
    vec2 m = mapa(q);
    if (fase == 0) {
      float raio = uPx * t;
      if (m.x < 0.35 * raio) {
        alvo = q; mat = m.y; achou = true; fase = 1; k = 0; q = alvo + E[0] * 0.0022;
        continue;
      }
      if (m.x / raio < perto) { perto = m.x / raio; tPerto = t; matPerto = m.y; }
      t += max(m.x * 0.82, 0.25 * raio);
      if (t > tFim || i > 110) {
        // Passou raspando: a borda sai suave, na medida em que o pixel cobre a forma.
        if (perto < 1.3) {
          alvo = ro + rd * tPerto; mat = matPerto; alfa = clamp(1.3 - perto, 0.0, 1.0);
          achou = true; fase = 1; k = 0; q = alvo + E[0] * 0.0022;
          continue;
        }
        break;
      }
      q = ro + rd * t;
    } else if (fase == 1) {
      n += E[k] * m.x;
      k++;
      if (k < 4) q = alvo + E[k] * 0.0022;
      else { n = normalize(n); fase = 2; k = 0; q = alvo + n * 0.025; }
    } else if (fase == 2) {
      oc += max(0.025 + 0.055 * float(k) - m.x, 0.0) * peso;
      peso *= 0.75;
      k++;
      if (k < 5) q = alvo + n * (0.025 + 0.055 * float(k));
      else { fase = 3; st = 0.04; q = alvo + n * 0.012 + LUZ * st; }
    } else {
      sombra = min(sombra, clamp(6.0 * m.x / st, 0.0, 1.0));
      st += clamp(m.x, 0.025, 0.1);
      if (sombra < 0.02 || st > 2.4) break;
      q = alvo + n * 0.012 + LUZ * st;
    }
  }
  if (!achou) {
    saida = vec4(0.0);
    return;
  }
  if (fase < 2) n = vec3(0.0, 0.0, 1.0);

  vec3 v = -rd;
  vec3 h = paraCabeca(alvo);
  vec3 cor = vec3(0.5);
  float brilho = 16.0, forca = 0.1, envolve = 0.12, pele = 0.0;
  vec3 reflexo = vec3(0.0);
  int id = int(mat + 0.5);

  if (id == 1) {
    cor = rosto(h, brilho, forca);
    envolve = 0.34;
    pele = 1.0;
    // Os dentes ficam dentro da boca: um pouco de luz própria para não virarem cinza.
    if (forca > 0.5) {
      reflexo = linear(cor) * 0.32;
      forca = 0.2;
    }
  } else if (id == 2) {
    cor = olhos(h);
    brilho = 90.0;
    forca = 0.35;
    vec3 r = reflect(-v, n);
    reflexo = vec3(1.0) * smoothstep(0.975, 0.993, dot(r, normalize(vec3(0.3, 0.42, 0.86))))
      + vec3(0.3, 0.38, 0.45) * smoothstep(0.985, 0.996, dot(r, normalize(vec3(-0.35, -0.2, 0.91))));
  } else if (id == 4) {
    float fios = ruido(vec3(h.x * 48.0 - h.y * 26.0, h.y * 40.0, h.z * 14.0));
    cor = mix(vec3(0.105, 0.062, 0.042), vec3(0.34, 0.215, 0.13), smoothstep(0.3, 0.85, fios));
    float grisalho = smoothstep(0.56, 0.72, abs(h.x)) * smoothstep(0.62, 0.36, h.y) * smoothstep(-0.25, 0.1, h.z);
    cor = mix(cor, vec3(0.62, 0.6, 0.58) * (0.75 + 0.5 * fios), grisalho * 0.8);
    brilho = 16.0;
    forca = 0.2;
  } else if (id == 8) {
    cor = vec3(0.055, 0.05, 0.06);
    brilho = 80.0;
    forca = 0.65;
  } else if (id == 9) {
    // Agasalho azul, com as faixas no peito e o zíper meio aberto sobre a camiseta branca.
    cor = vec3(0.05, 0.22, 0.6) * (0.95 + 0.1 * ruido(alvo * 60.0));
    vec2 p = alvo.xy;
    if (p.y < -1.93 && p.y > -2.09) cor = vec3(0.24, 0.8, 0.94);
    if (p.y < -2.13 && p.y > -2.19) cor = vec3(0.95, 0.62, 0.1);
    if (alvo.z > -0.1) {
      float vao = abs(p.x) - (p.y + 2.3) * 0.34;
      if (vao < 0.0 && p.y > -2.3) {
        cor = vec3(0.9, 0.93, 0.96);
        if (abs(p.x) - (p.y + 1.62) * 0.55 < 0.0 && p.y > -1.62) {
          cor = vec3(0.745, 0.515, 0.38);
          pele = 1.0;
          envolve = 0.34;
        }
      } else if (vao < 0.035 && p.y > -2.32) cor = vec3(0.72, 0.76, 0.82);
      if (abs(p.x) < 0.024 && p.y <= -2.3) cor = vec3(0.62, 0.66, 0.72);
      // O cordão do apito.
      float cordao = ateSegmento(vec2(abs(p.x), p.y), vec2(0.37, -1.34), vec2(0.035, -1.99));
      if (cordao < 0.03) cor = vec3(0.86, 0.13, 0.12);
      // O símbolo do app no peito.
      vec2 b = (p - vec2(0.64, -2.55)) / 0.46;
      if (abs(b.x) < 0.5 && abs(b.y) < 0.5) cor = mix(cor, vec3(0.97, 0.98, 1.0), texture(uAncora, vec2(0.5 + b.x, 0.5 - b.y)).a);
    }
    brilho = 14.0;
    forca = 0.12;
  } else if (id == 10) {
    cor = vec3(0.035, 0.14, 0.42);
    // Filete branco só na gola.
    if (alvo.y > -1.225 && alvo.y < -1.0 && abs(alvo.x) < 0.62) cor = vec3(0.92, 0.95, 0.98);
    brilho = 14.0;
    forca = 0.12;
  } else if (id == 12) {
    cor = vec3(0.66, 0.7, 0.76);
    vec3 r = reflect(-v, n);
    reflexo = mix(vec3(0.05, 0.08, 0.12), vec3(0.75, 0.86, 1.0), smoothstep(-0.2, 0.8, r.y)) * 0.4;
    brilho = 70.0;
    forca = 0.8;
  } else {
    cor = vec3(0.755, 0.53, 0.395) * (0.97 + 0.06 * ruido(alvo * 14.0));
    brilho = 20.0;
    forca = 0.12;
    envolve = 0.34;
    pele = 1.0;
  }

  float ndl = dot(n, LUZ);
  float difusa = clamp((ndl + envolve) / (1.0 + envolve), 0.0, 1.0);
  float sol = difusa * mix(0.28, 1.0, sombra);
  vec3 luz = vec3(1.42, 1.26, 1.04) * sol;
  // Na pele, a passagem da luz para a sombra fica avermelhada, como luz atravessando.
  if (pele > 0.5) luz *= mix(vec3(1.0, 0.7, 0.6), vec3(1.0), smoothstep(0.05, 0.65, sol));
  float aberto = clamp(1.0 - 2.1 * oc, 0.0, 1.0);
  luz += (vec3(0.34, 0.47, 0.66) * (0.6 + 0.4 * n.y) + vec3(0.28, 0.25, 0.2) * (0.5 - 0.5 * n.y)
    + vec3(0.42, 0.4, 0.42) * max(dot(n, normalize(vec3(-0.55, 0.08, 0.83))), 0.0)) * mix(0.35, 1.0, aberto) * 0.8;
  vec3 c = linear(cor) * luz;
  c += vec3(1.0, 0.95, 0.88) * pow(max(dot(n, normalize(LUZ + v)), 0.0), brilho) * forca * sombra * step(0.0, ndl);
  // Contorno de céu, para o personagem descolar do fundo.
  float borda = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 3.0);
  c += vec3(0.4, 0.68, 0.95) * borda * clamp(0.3 + 0.9 * n.x + 0.55 * n.y, 0.0, 1.0) * 0.55 * aberto;
  c += reflexo;
  c = c * 1.06 / (1.0 + c * 0.17);
  c = pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2));
  saida = vec4(c * alfa, alfa);
}`

const soma = (a, b) => a.map((v, i) => v + b[i])
const menos = (a, b) => a.map((v, i) => v - b[i])
const vezes = (a, k) => a.map((v) => v * k)
const mistura = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
const norma = (a) => vezes(a, 1 / (Math.hypot(...a) || 1))
const escalar = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0)
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const limite = (v) => Math.max(0, Math.min(1, v))

/** O braço e a mão de cada gesto, com "p" de 0 (abaixado) a 1 (no lugar). */
function pose(gesto, p, aceno) {
  const k = 1 - (1 - limite(p)) ** 3
  let ombro, cotovelo, punho, dedos, palma, abre, lado
  if (gesto === 'explica') {
    lado = 1
    ombro = [1.26, -1.78, -0.18]
    cotovelo = mistura([1.66, -2.95, 0], [1.74, -2.74, 0.44], k)
    punho = mistura([1.6, -3.95, 0.3], [1.22 + Math.sin(aceno) * 0.07, -2.14 + Math.sin(aceno * 1.7) * 0.06, 1.0], k)
    dedos = norma(mistura([0, -1, 0], [0.8, 0.34, 0.5], k))
    palma = [-0.1, 0.84, 0.54]
    abre = 0.85
  } else {
    lado = 1
    ombro = [1.26, -1.78, -0.18]
    cotovelo = mistura([1.66, -2.95, 0], [1.8, -1.98, 0.34], k)
    punho = mistura([1.6, -3.95, 0.3], [1.48 + Math.sin(aceno) * 0.1, -1.05, 0.62], k)
    dedos = [-Math.sin(aceno), Math.cos(aceno), 0]
    palma = [-0.12, 0, 1]
    abre = 1
  }
  const z = norma(menos(palma, vezes(dedos, escalar(palma, dedos))))
  const x = cruz(dedos, z)
  // Linhas x, dedos e palma: a matriz leva do mundo para o espaço da mão.
  return { lado, ombro, cotovelo, punho, abre, mao: [x[0], dedos[0], z[0], x[1], dedos[1], z[1], x[2], dedos[2], z[2]] }
}

let oficina

function montar(ancora) {
  const tela = new OffscreenCanvas(1400, 1800)
  const gl = tela.getContext('webgl2', { premultipliedAlpha: true, antialias: false, alpha: true })
  if (!gl) throw new Error('Sem WebGL2 para desenhar o Professor')
  const compilar = (tipo, fonte) => {
    const s = gl.createShader(tipo)
    gl.shaderSource(s, fonte)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('Shader do Professor: ' + gl.getShaderInfoLog(s))
    return s
  }
  const prog = gl.createProgram()
  gl.attachShader(prog, compilar(gl.VERTEX_SHADER, VERTICE))
  gl.attachShader(prog, compilar(gl.FRAGMENT_SHADER, PINTURA))
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('Programa do Professor: ' + gl.getProgramInfoLog(prog))
  gl.useProgram(prog)
  const u = new Proxy({}, { get: (guardados, nome) => (guardados[nome] ??= gl.getUniformLocation(prog, nome)) })

  // O símbolo do app vira textura, para o peito do agasalho.
  const desenho = new OffscreenCanvas(256, 256)
  const d = desenho.getContext('2d')
  if (ancora) {
    d.scale(256 / 960, 256 / 960)
    d.translate(0, 960)
    d.fillStyle = '#ffffff'
    d.fill(ancora)
  }
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, desenho)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.uniform1i(u.uAncora, 0)
  return { tela, gl, u }
}

/**
 * boca 0..1 (aberta), piscada 0..1, sobrancelha 0..1 (levantada), sorriso 0..1, oculos 0 (no lugar) a
 * 1 (escorregados no nariz), gesto 'aceno' | 'explica' | null com gestoP 0..1, selfie: mostra o braço que
 * segura o celular, semOculos: sem óculos, giro: [lado, cima, inclina] da cabeça em radianos, olhar: [x, y],
 * logo: Path2D do símbolo do app (no desenho dos ícones Material, 960 × 960).
 */
export function boneco(g, { boca = 0, largura = 1, piscada = 0, sobrancelha = 0, sorriso = 0.55, oculos = 0, gesto = null, gestoP = 1, aceno = 0, selfie = false, semOculos = false, giro = [0, 0, 0], olhar = [0, 0], logo, nitidez = 1 }) {
  oficina ??= montar(logo)
  const { tela, gl, u } = oficina
  if (gl.isContextLost()) throw new Error('A placa de vídeo parou no meio do desenho do Professor')

  // Só calcula o pedaço que aparece na tela.
  const m = g.getTransform()
  const volta = m.inverse()
  const cantos = [[0, 0], [g.canvas.width, 0], [0, g.canvas.height], [g.canvas.width, g.canvas.height]].map(([x, y]) => volta.transformPoint({ x, y }))
  const u0 = Math.max(LIMITES[0], Math.min(...cantos.map((c) => c.x)) - 4)
  const v0 = Math.max(LIMITES[1], Math.min(...cantos.map((c) => c.y)) - 4)
  const u1 = Math.min(LIMITES[2], Math.max(...cantos.map((c) => c.x)) + 4)
  const v1 = Math.min(LIMITES[3], Math.max(...cantos.map((c) => c.y)) + 4)
  if (u1 <= u0 || v1 <= v0) return

  const s = Math.hypot(m.a, m.b) * nitidez
  const w = Math.max(1, Math.ceil((u1 - u0) * s))
  const h = Math.max(1, Math.ceil((v1 - v0) * s))
  if (w > tela.width || h > tela.height) {
    tela.width = Math.max(w, tela.width)
    tela.height = Math.max(h, tela.height)
  }

  // A rotação da cabeça: a matriz (por linhas) é passada como colunas, ou seja, já invertida.
  const [a, b, c] = giro
  const [sa, ca, sb, cb, sc, cc] = [Math.sin(a), Math.cos(a), Math.sin(b), Math.cos(b), Math.sin(c), Math.cos(c)]
  const R = [
    ca * cc + sa * sb * sc, -ca * sc + sa * sb * cc, sa * cb,
    cb * sc, cb * cc, -sb,
    -sa * cc + ca * sb * sc, sa * sc + ca * sb * cc, ca * cb,
  ]
  const pivo = [0, -0.75, -0.05]
  const camera = menos([olhar[0], olhar[1], DIST], pivo)
  const olhando = soma([0, 1, 2].map((i) => R[i] * camera[0] + R[3 + i] * camera[1] + R[6 + i] * camera[2]), pivo)

  const braco = gesto && gestoP > 0.001 ? pose(gesto, gestoP, aceno) : null

  gl.viewport(0, 0, w, h)
  gl.uniform4f(u.uRegiao, u0, v0, u1, v1)
  gl.uniform2f(u.uTam, w, h)
  gl.uniform1f(u.uPx, 1 / (ESCALA * s * DIST))
  gl.uniform1i(u.uPassos, 180)
  gl.uniformMatrix3fv(u.uCab, false, R)
  gl.uniform1f(u.uBoca, limite(boca))
  gl.uniform1f(u.uLargura, largura)
  gl.uniform1f(u.uPiscada, limite(piscada))
  gl.uniform1f(u.uSobrancelha, limite(sobrancelha))
  gl.uniform1f(u.uOculos, limite(oculos))
  gl.uniform1f(u.uSorriso, limite(sorriso))
  gl.uniform3fv(u.uOlhar, olhando)
  gl.uniform1i(u.uBraco, braco?.lado ?? 0)
  gl.uniform3fv(u.uOmbro, braco?.ombro ?? [0, 0, 0])
  gl.uniform3fv(u.uCotovelo, braco?.cotovelo ?? [0, 0, 0])
  gl.uniform3fv(u.uPulso, braco?.punho ?? [0, 0, 0])
  gl.uniformMatrix3fv(u.uMao, false, braco?.mao ?? [1, 0, 0, 0, 1, 0, 0, 0, 1])
  gl.uniform1f(u.uAbre, braco?.abre ?? 1)
  gl.uniform1i(u.uSelfie, selfie ? 1 : 0)
  gl.uniform1i(u.uSemOculos, semOculos ? 1 : 0)

  // Em faixas, para a placa de vídeo não ficar presa num quadro grande.
  gl.enable(gl.SCISSOR_TEST)
  for (let y = 0; y < h; y += 120) {
    gl.scissor(0, y, w, Math.min(120, h - y))
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.flush()
  }

  g.save()
  g.imageSmoothingQuality = 'high'
  g.shadowColor = 'rgba(0,22,40,.38)'
  g.shadowBlur = 34 * Math.min(1, Math.hypot(m.a, m.b))
  g.drawImage(tela, 0, tela.height - h, w, h, u0, v0, w / s, h / s)
  g.restore()
}
