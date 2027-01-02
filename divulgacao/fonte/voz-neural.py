"""A voz do personal virtual no Reels em formato UGC: voz neural brasileira do projeto Piper ("faber", treinada com áudio de
domínio público), rodando neste computador. Nenhum texto sai da máquina.

  python -I voz-neural.py studio/falas-ugc.json studio/voz-ugc --ritmo 0.95
  python -I voz-neural.py --fonemas "Bora treinar!"       (só mostra como cada palavra será lida)

Grava um WAV por fala e o palavras.json, com o instante em que cada palavra começa (para a legenda).
Precisa de `pip install onnxruntime numpy` e da pasta piper/ (fora do git; ou outra, indicada em PIPER_DIR), com dois downloads:
  piper/programa/  <- piper_windows_amd64.zip extraído (github.com/rhasspy/piper, versão 2023.11.14-2)
  piper/pt_BR-faber-medium.onnx e .json  (huggingface.co/rhasspy/piper-voices, pt/pt_BR/faber/medium)
"""
import argparse
import ctypes
import json
import os
import re
import sys
import unicodedata
import wave
from pathlib import Path

import numpy as np
import onnxruntime as ort

AQUI = Path(__file__).resolve().parent
PIPER = Path(os.environ.get('PIPER_DIR') or AQUI / 'piper')
MODELO = PIPER / 'pt_BR-faber-medium.onnx'
ESPEAK = PIPER / 'programa' / 'piper'

# Palavras que o fonetizador lê errado, escritas como se fala no Brasil (alfabeto fonético).
CORRECOES = {
    'píer': 'pˈiɛɾ',
    'pier': 'pˈiɛɾ',
    'ia': 'ˌiˈa',
    'tô': 'tˈo',
    'tá': 'tˈa',
    'pro': 'pɾʊ',
    'pra': 'pɾɐ',
    'hein': 'ˈeɪ̃',
    'bora': 'bˈɔɾɐ',
    # O artigo "o" sozinho saía como o nome da letra.
    'o': 'ʊ',
    'bike': 'bˈaɪki',
    'personal': 'pˈɛɾsonaʊ',
    'vixe': 'vˈiʃi',
    'direct': 'dˌaɪɾˈɛktʃi',
}


# ---------- fonemas (espeak-ng que vem com o Piper) ----------

_espeak = ctypes.CDLL(str(ESPEAK / 'espeak-ng.dll'))
_espeak.espeak_Initialize.argtypes = [ctypes.c_int, ctypes.c_int, ctypes.c_char_p, ctypes.c_int]
_espeak.espeak_TextToPhonemes.restype = ctypes.c_char_p
_espeak.espeak_TextToPhonemes.argtypes = [ctypes.POINTER(ctypes.c_char_p), ctypes.c_int, ctypes.c_int]
if _espeak.espeak_Initialize(2, 0, str(ESPEAK).encode(), 0x8000) <= 0:
    sys.exit('espeak-ng não iniciou')
_espeak.espeak_SetVoiceByName(b'pt-br')


def _fonetizar(texto):
    """Um trecho sem pontuação -> os fonemas, com as palavras separadas por espaço."""
    bruto = ctypes.c_char_p(texto.encode('utf-8'))
    partes = []
    while bruto.value is not None:
        saida = _espeak.espeak_TextToPhonemes(ctypes.byref(bruto), 1, 0x02)
        if saida:
            partes.append(saida.decode('utf-8'))
    junto = re.sub(r'\([a-z\-]+\)', '', ' '.join(partes))
    # O espeak que vem no Piper é mais antigo que o usado no treino da voz: o "r" de "proa", o "e" de
    # "que" e o "a" do fim saem com símbolos que ela quase nunca ouviu.
    junto = junto.replace('ə', '').replace('r', 'ɾ').replace('y', 'i').replace('æ', 'ɐ').replace('aː', 'a')
    return junto.split()


def _limpa(palavra):
    return re.sub(r'[^\wÀ-ÿ-]', '', palavra).lower()


def fonemas(trecho):
    """[(palavra escrita, fonemas)] de um trecho sem pontuação."""
    palavras = trecho.split()
    ditas = _fonetizar(trecho)
    if len(ditas) != len(palavras):
        # O fonetizador juntou palavras: fala uma a uma, para saber onde cada uma começa.
        ditas = [''.join(_fonetizar(p)) for p in palavras]
    return [(p, CORRECOES.get(_limpa(p), d)) for p, d in zip(palavras, ditas)]


def frases(texto):
    """Divide em frases e trechos: [[(palavra, fonemas, pontuação)]]."""
    saida = [[]]
    for trecho, ponto in re.findall(r'([^.!?…,;:]+)([.!?…,;:]*)', texto):
        itens = [[p, f, ''] for p, f in fonemas(trecho.strip())]
        if not itens:
            continue
        itens[-1][2] = ponto[:1].replace('…', '.')
        saida[-1].extend(itens)
        if ponto[:1] in ('.', '!', '?', '…'):
            saida.append([])
    return [f for f in saida if f]


# ---------- a rede ----------

def _varint(b, i):
    n = s = 0
    while True:
        n |= (b[i] & 0x7F) << s
        s += 7
        i += 1
        if b[i - 1] < 0x80:
            return n, i


def _campos(b, ini, fim):
    """Os campos de uma mensagem protobuf: (número, começo do conteúdo, fim do conteúdo, começo do campo)."""
    i = ini
    while i < fim:
        comeco = i
        chave, i = _varint(b, i)
        tipo = chave & 7
        if tipo == 2:
            n, i = _varint(b, i)
            yield chave >> 3, i, i + n, comeco
            i += n
        else:
            if tipo == 0:
                _, j = _varint(b, i)
            else:
                j = i + (8 if tipo == 1 else 4)
            yield chave >> 3, i, j, comeco
            i = j


def _codificar(n):
    saida = bytearray()
    while True:
        saida.append(n & 0x7F | (0x80 if n > 0x7F else 0))
        n >>= 7
        if not n:
            return bytes(saida)


def _mensagem(numero, conteudo):
    return _codificar(numero << 3 | 2) + _codificar(len(conteudo)) + conteudo


def _com_duracoes(modelo):
    """O modelo pedindo também a duração de cada som (a saída do "Ceil"), sem mexer no arquivo."""
    grafo = next(c for c in _campos(modelo, 0, len(modelo)) if c[0] == 7)
    _, ini, fim, comeco = grafo
    nome = None
    for numero, a, z, _ in _campos(modelo, ini, fim):
        if numero != 1:
            continue
        no = {}
        for n2, a2, z2, _ in _campos(modelo, a, z):
            no.setdefault(n2, modelo[a2:z2])
        if no.get(4) == b'Ceil':
            nome = no[2]
            break
    if nome is None:
        sys.exit('não achei as durações no modelo')
    tipo = _mensagem(1, _codificar(1 << 3) + _codificar(1))  # tensor de float
    novo = modelo[ini:fim] + _mensagem(12, _mensagem(1, nome) + _mensagem(2, tipo))
    return modelo[:comeco] + _mensagem(7, novo) + modelo[fim:], nome.decode()


class Voz:
    def __init__(self):
        config = json.loads(MODELO.with_suffix('.onnx.json').read_text(encoding='utf-8'))
        self.mapa = config['phoneme_id_map']
        self.grupos = {tuple(g) for g in config.get('vowel_clusters', [])}
        self.taxa = config['audio']['sample_rate']
        self.salto = config['hop_length']
        modelo, self.duracoes = _com_duracoes(MODELO.read_bytes())
        opcoes = ort.SessionOptions()
        opcoes.log_severity_level = 3
        self.rede = ort.InferenceSession(modelo, opcoes, providers=['CPUExecutionProvider'])

    def _simbolos(self, fonemas_da_palavra):
        s = list(unicodedata.normalize('NFD', fonemas_da_palavra))
        junto = []
        for c in s:
            if junto and (junto[-1], c) in self.grupos:
                junto[-1] += c
            else:
                junto.append(c)
        return [c for c in junto if c in self.mapa]

    def falar(self, texto, ritmo=1.0, variacao=0.55, semente=7):
        """O áudio (float, mono) e o instante em que cada palavra começa."""
        np.random.seed(semente)
        audio = []
        marcas = []
        passado = 0
        for frase in frases(texto):
            ids = list(self.mapa['^']) + list(self.mapa['_'])
            onde = []
            for i, (palavra, ditos, ponto) in enumerate(frase):
                onde.append((len(ids), palavra))
                simbolos = self._simbolos(ditos) + ([ponto] if ponto else [])
                if i < len(frase) - 1:
                    simbolos.append(' ')
                for s in simbolos:
                    ids += self.mapa[s] + self.mapa['_']
            ids += self.mapa['$']
            entrada = {
                'input': np.array([ids], dtype=np.int64),
                'input_lengths': np.array([len(ids)], dtype=np.int64),
                'scales': np.array([variacao, 1 / ritmo, 0.45], dtype=np.float32),
            }
            som, tempos = self.rede.run(['output', self.duracoes], entrada)
            som = som.reshape(-1)
            inicio = np.concatenate([[0], np.cumsum(tempos.reshape(-1))]) * self.salto / self.taxa
            marcas += [[round(passado / self.taxa + float(inicio[k]), 3), palavra] for k, palavra in onde]
            pausa = np.zeros(int(self.taxa * 0.12), dtype=np.float32)
            audio += [som, pausa]
            passado += len(som) + len(pausa)
        junto = np.concatenate(audio[:-1])
        pico = float(np.max(np.abs(junto))) or 1.0
        return junto * (0.89 / pico), marcas


def gravar(caminho, som, taxa):
    with wave.open(str(caminho), 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(taxa)
        w.writeframes((np.clip(som, -1, 1) * 32767).astype('<i2').tobytes())


def principal():
    a = argparse.ArgumentParser()
    a.add_argument('falas', help='arquivo .json com as falas, ou o texto quando usar --fonemas')
    a.add_argument('saida', nargs='?', help='pasta dos WAVs')
    a.add_argument('--ritmo', type=float, default=1.0, help='velocidade da fala (1 = normal)')
    a.add_argument('--fonemas', action='store_true', help='só mostra a leitura de cada palavra')
    args = a.parse_args()
    sys.stdout.reconfigure(encoding='utf-8')
    if args.fonemas:
        for frase in frases(args.falas):
            print(' | '.join(f'{p} = {f}{ponto}' for p, f, ponto in frase))
        return
    lista = json.loads(Path(args.falas).read_text(encoding='utf-8'))
    pasta = Path(args.saida)
    pasta.mkdir(parents=True, exist_ok=True)
    voz = Voz()
    marcas = {}
    for nome, texto in lista.items():
        som, marcas[nome] = voz.falar(texto, args.ritmo)
        gravar(pasta / f'{nome}.wav', som, voz.taxa)
        print(f'{nome}: {len(som) / voz.taxa:.2f}s, {len(marcas[nome])} palavras')
    (pasta / 'palavras.json').write_text(json.dumps(marcas, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8', newline='\n')


if __name__ == '__main__':
    principal()
