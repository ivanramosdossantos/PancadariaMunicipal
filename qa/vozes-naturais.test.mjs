import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const read = path => readFileSync(path, 'utf8');

test('Falas naturais aprovadas estão vinculadas aos personagens', () => {
  const elenco = read('src/elenco.js');
  for (const id of ['patomilgrau', ...(elenco.includes("id: 'piacaminhao'") ? ['piacaminhao'] : [])]) {
    const bloco = elenco.slice(elenco.indexOf("id: '" + id + "'")).split('  },')[0];
    assert.match(bloco, /voz: true, somArcade: false/);
    for (const momento of ['selecao','especial','vitoria']) {
      const nome = 'src/lutadores/' + id + '/vozes/' + momento + '.mp3';
      assert.ok(existsSync(nome), nome);
      const bytes = readFileSync(nome);
      assert.ok(bytes.length > 4000, nome);
      assert.ok(bytes.subarray(0,3).toString('ascii') === 'ID3' || bytes[0] === 0xff, nome + ' precisa ser MP3');
    }
  }
});

test('Piá dos Caminhão grita o mesmo bordão no ataque comum e no especial', () => {
  if (!existsSync('src/lutadores/piacaminhao/ficha.json')) return;
  const base = 'src/lutadores/piacaminhao/vozes/';
  assert.deepEqual(readFileSync(base + 'ataque.mp3'), readFileSync(base + 'especial.mp3'));
  assert.match(read('src/municipal.js'), /if \(kind === 'swing'\) falarPia\(perfil\)/);
  assert.match(read('src/municipal.js'), /tocarMotorCaminhao\(audio\)/);
});
