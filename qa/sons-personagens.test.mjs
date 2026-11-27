import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tocarSomArcade } from '../src/audio/sons-personagens.js';

const texto = caminho => readFileSync(caminho, 'utf8');

class Parametro {
  setValueAtTime() {}
  linearRampToValueAtTime() {}
  exponentialRampToValueAtTime() {}
  cancelScheduledValues() {}
  setTargetAtTime() {}
}
class NoAudio {
  constructor() {
    this.gain = new Parametro();
    this.frequency = new Parametro();
  }
  connect(proximo) { return proximo; }
  disconnect() {}
  start(quando) { assert.ok(Number.isFinite(quando)); }
  stop(quando) { assert.ok(Number.isFinite(quando)); }
}
class ContextoAudio {
  constructor() {
    this.currentTime = 2;
    this.state = 'running';
    this.sampleRate = 22050;
    this.destination = new NoAudio();
    this.criados = 0;
  }
  createGain() { this.criados++; return new NoAudio(); }
  createOscillator() { this.criados++; return new NoAudio(); }
  createBiquadFilter() { this.criados++; return new NoAudio(); }
  createBuffer(_canais, tamanho) {
    assert.ok(tamanho >= 1);
    return { getChannelData: () => new Float32Array(tamanho) };
  }
  createBufferSource() { this.criados++; return new NoAudio(); }
}

test('Pato Mil Grau e Pia dos Caminhao têm sons de seleção, especial e vitória', () => {
  const elenco = texto('src/elenco.js');
  const voz = texto('src/vozes.js');
  for (const id of ['patomilgrau', 'piacaminhao']) {
    if (elenco.includes("id: '" + id + "'")) {
      const bloco = elenco.slice(elenco.indexOf("id: '" + id + "'"));
      assert.match(bloco.slice(0, 600), /voz: true, somArcade: false/);
    }
    for (const momento of ['selecao', 'especial', 'vitoria']) {
      const audio = new ContextoAudio();
      const som = tocarSomArcade(audio, id, momento);
      assert.ok(som, id + '/' + momento);
      assert.ok(audio.criados > 4, id + '/' + momento);
      som.parar();
    }
  }
  assert.match(voz, /tocarSomArcade\(audio, perfil.id, momento/);
  assert.match(voz, /reduzirMusica\(true\)/);
});

test('Sem AudioContext ativo e IDs desconhecidos falham silenciosamente', () => {
  assert.equal(tocarSomArcade(null, 'patomilgrau', 'selecao'), null);
  assert.equal(tocarSomArcade(new ContextoAudio(), 'outro', 'selecao'), null);
  const audio = new ContextoAudio();
  audio.state = 'suspended';
  assert.equal(tocarSomArcade(audio, 'piacaminhao', 'especial'), null);
});
