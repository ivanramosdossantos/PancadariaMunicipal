import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const read = path => readFileSync(path, 'utf8');

test('Piá do dianho tem arquivo de fala MP3 válido e pronto para browser', () => {
  const path = 'src/lutadores/piacaminhao/vozes/ataque.mp3';
  assert.ok(existsSync(path), 'Áudio do ataque precisa estar no pacote');
  const bytes = readFileSync(path);
  assert.ok(bytes.byteLength > 3000, 'Áudio de ataque não pode ser vazio');
  assert.equal(bytes.subarray(0, 3).toString('ascii'), 'ID3');
});

test('Fala do Piá dispara apenas nos golpes aceitos e sem spam', () => {
  const scene = read('src/scenes/BattleScene.js');
  const main = read('src/municipal.js');
  const voice = read('src/vozes.js');
  assert.equal((scene.match(/this\.sound\('swing', fighter\.profile\)/g) ?? []).length, 3);
  assert.match(main, /if \(kind === 'swing'\) falarPia\(perfil\)/);
  assert.match(main, /if \(!forcar && agora - ultimaFalaPia < 2700\) return/);
  assert.match(main, /if \(kind === 'piacaminhao' && tocarMotorCaminhao\(audio\)\)/);
  assert.match(main, /vozes\?\.tocar\(perfil, 'ataque'\)/);
  assert.match(voice, /carregar\(perfil, 'ataque'\)/);
  assert.match(voice, /perfil\.somArcade && momento !== 'ataque'/);
  assert.match(voice, /if \(perfil && kind !== 'swing'\)/); // Checagem negativa será feita no módulo principal abaixo.
});

test('É um recurso de homologação, sem mexer no elenco oficial', () => {
  const main = read('src/municipal.js');
  const html = read('index.html');
  assert.match(main, /if \(perfil && kind !== 'swing'\) vozes\.tocar\(perfil, 'especial'\)/);
  assert.match(html, /municipal\.js\?v=pia-fala-v1/);
});
