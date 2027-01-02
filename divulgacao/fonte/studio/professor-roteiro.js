// O Reels do Professor (formato UGC): o personagem em 3D "grava" como num vídeo de celular e dá a
// aula em três partes. Cada fala tem um WAV em voz-professor/ e o instante de cada palavra em
// voz-professor/palavras.json (../voz-neural.py gera os dois).
export const FALAS = {
  gancho: 'Atenção, turma! Que postura de camarão é essa?',
  prazer: 'Prazer, sou o Professor do sisMobilidade. Hoje a aula é rapidinha.',
  raiox: 'Aula um: raio X com inteligência artificial. Uma foto de frente, outra de lado,',
  nota: 'e sai a sua nota, com o que tá torto. Cabeça lá na frente?',
  vixe: 'Vixe!',
  treino: 'Aula dois: montar treino. Diga o objetivo, os dias, o tempo, e se é em casa ou na academia.',
  semana: 'Pronto! O mês inteiro montado, já ajustado pelo seu raio X.',
  troca: 'Não curtiu o de hoje? Toca em trocar. Nem fico chateado.',
  pouquinho: 'Só um pouquinho.',
  modos: 'Aula três: calistenia, academia, yoga, respiração, corrida e bike.',
  boletim: 'E no boletim, você acompanha a sua evolução.',
  tempo: 'Sem tempo? Quinze minutos você gasta só escolhendo filme!',
  chama: 'Lição de casa: aponta a câmera pro código e começa hoje. Dúvida? Chama no direct.',
  manda: 'Turma dispensada!',
}

/** Pedaços escritos na legenda diferente do que a voz diz. */
export const NA_LEGENDA = { 'raio X': 'raio-X', 'raio X.': 'raio-X.', 'Quinze minutos': '15 minutos' }
