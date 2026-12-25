// MP4 simples (H.264 + AAC), com o índice no começo do arquivo, para abrir em qualquer celular.
const juntar = (partes) => {
  const out = new Uint8Array(partes.reduce((s, p) => s + p.length, 0))
  let o = 0
  for (const p of partes) {
    out.set(p, o)
    o += p.length
  }
  return out
}
const u8 = (...v) => Uint8Array.from(v, (n) => n & 255)
const u16 = (n) => u8(n >>> 8, n)
const u32 = (n) => u8(n >>> 24, n >>> 16, n >>> 8, n)
const txt = (s) => new TextEncoder().encode(s)
const zeros = (n) => new Uint8Array(n)
const box = (tipo, ...partes) => {
  const corpo = juntar(partes)
  return juntar([u32(corpo.length + 8), txt(tipo), corpo])
}
const full = (tipo, versao, flags, ...partes) => box(tipo, u8(versao, flags >>> 16, flags >>> 8, flags), ...partes)
const MATRIZ = juntar([0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000].map(u32))
const desc = (tag, ...partes) => {
  const corpo = juntar(partes)
  return juntar([u8(tag, corpo.length), corpo])
}

function stbl(trilha, deslocamentos) {
  const { entrada, amostras, delta, blocos } = trilha
  const porBloco = []
  blocos.forEach((b, i) => {
    if (porBloco.at(-1)?.n !== b.length) porBloco.push({ primeiro: i + 1, n: b.length })
  })
  const tabelas = [
    full('stsd', 0, 0, u32(1), entrada),
    full('stts', 0, 0, u32(1), u32(amostras.length), u32(delta)),
  ]
  // Só quando o codificador reordena quadros (B-frames).
  if (amostras.some((s, i) => s.ordem !== undefined && s.ordem !== i)) {
    tabelas.push(full('ctts', 1, 0, u32(amostras.length), ...amostras.map((s, i) => juntar([u32(1), u32((s.ordem - i) * delta)]))))
  }
  if (amostras.some((s) => s.chave === false)) {
    const chaves = amostras.flatMap((s, i) => (s.chave ? [i + 1] : []))
    tabelas.push(full('stss', 0, 0, u32(chaves.length), ...chaves.map(u32)))
  }
  tabelas.push(
    full('stsc', 0, 0, u32(porBloco.length), ...porBloco.map((p) => juntar([u32(p.primeiro), u32(p.n), u32(1)]))),
    full('stsz', 0, 0, u32(0), u32(amostras.length), ...amostras.map((s) => u32(s.dados.length))),
    full('stco', 0, 0, u32(deslocamentos.length), ...deslocamentos.map(u32)),
  )
  return box('stbl', ...tabelas)
}

function trak(id, trilha, deslocamentos) {
  const video = trilha.tipo === 'video'
  const durFilme = Math.round((trilha.amostras.length * trilha.delta * 1000) / trilha.escala)
  return box(
    'trak',
    full('tkhd', 0, 7, u32(0), u32(0), u32(id), u32(0), u32(durFilme), zeros(8), u16(0), u16(0), u16(video ? 0 : 0x100), u16(0), MATRIZ, u32(video ? trilha.largura * 65536 : 0), u32(video ? trilha.altura * 65536 : 0)),
    box(
      'mdia',
      full('mdhd', 0, 0, u32(0), u32(0), u32(trilha.escala), u32(trilha.amostras.length * trilha.delta), u16(0x55c4), u16(0)),
      full('hdlr', 0, 0, u32(0), txt(video ? 'vide' : 'soun'), zeros(12), txt(video ? 'Video\0' : 'Audio\0')),
      box(
        'minf',
        video ? full('vmhd', 0, 1, zeros(8)) : full('smhd', 0, 0, zeros(4)),
        box('dinf', full('dref', 0, 0, u32(1), full('url ', 0, 1))),
        stbl(trilha, deslocamentos),
      ),
    ),
  )
}

export function montarMp4(video, audio) {
  const avc1 = box(
    'avc1', zeros(6), u16(1), zeros(16), u16(video.largura), u16(video.altura), u32(0x480000), u32(0x480000), u32(0), u16(1), zeros(32), u16(24), u16(0xffff),
    box('avcC', video.avcC),
    box('colr', txt('nclx'), u16(1), u16(1), u16(1), u8(0)),
  )
  const mp4a = box(
    'mp4a', zeros(6), u16(1), zeros(8), u16(audio.canais), u16(16), zeros(4), u32(audio.sr * 65536),
    full('esds', 0, 0, desc(3, u16(1), u8(0), desc(4, u8(0x40, 0x15), zeros(3), u32(audio.taxa), u32(audio.taxa), desc(5, audio.asc)), desc(6, u8(2)))),
  )
  const segundos = video.amostras.length / 30
  const tv = { ...video, tipo: 'video', escala: 30000, delta: 1000, entrada: avc1 }
  const ta = { ...audio, tipo: 'audio', escala: audio.sr, delta: 1024, entrada: mp4a }
  // Intercala um segundo de imagem e um de som.
  const cortar = (amostras, porSegundo) => {
    const blocos = []
    for (let s = 0; s < Math.ceil(segundos); s++) {
      const bloco = amostras.slice(Math.floor(s * porSegundo), s === Math.ceil(segundos) - 1 ? amostras.length : Math.floor((s + 1) * porSegundo))
      if (bloco.length) blocos.push(bloco)
    }
    return blocos
  }
  tv.blocos = cortar(tv.amostras, 30)
  ta.blocos = cortar(ta.amostras, audio.sr / 1024)

  const ftyp = box('ftyp', txt('isom'), u32(512), txt('isom'), txt('iso2'), txt('avc1'), txt('mp41'))
  const dados = []
  const relativos = [[], []]
  let pos = 0
  for (let s = 0; s < Math.max(tv.blocos.length, ta.blocos.length); s++) {
    ;[tv, ta].forEach((t, i) => {
      const bloco = t.blocos[s]
      if (!bloco) return
      relativos[i].push(pos)
      for (const a of bloco) {
        dados.push(a.dados)
        pos += a.dados.length
      }
    })
  }
  const moov = (base) =>
    box(
      'moov',
      full('mvhd', 0, 0, u32(0), u32(0), u32(1000), u32(Math.round(segundos * 1000)), u32(0x10000), u16(0x100), zeros(10), MATRIZ, zeros(24), u32(3)),
      trak(1, tv, relativos[0].map((p) => p + base)),
      trak(2, ta, relativos[1].map((p) => p + base)),
    )
  const base = ftyp.length + moov(0).length + 8
  return new Blob([ftyp, moov(base), u32(pos + 8), txt('mdat'), ...dados], { type: 'video/mp4' })
}
