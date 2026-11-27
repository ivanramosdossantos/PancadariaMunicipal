import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = file => readFileSync(file, 'utf8');
const roster = read('src/elenco.js');
const effects = read('src/especiais.js');
const main = read('src/municipal.js');
const html = read('index.html');
const skill = JSON.parse(read('src/lutadores/piacaminhao/ficha.json'));
const dir = 'src/lutadores/piacaminhao/';

test('Piá dos Caminhão entra em produção sem remover personagens', () => {
  assert.match(roster, /id: 'piacaminhao', nome: 'Piá dos Caminhão'/);
  assert.match(roster, /especial: 'Comboio Mil Grau'/);
  assert.match(roster, /veiculo: 'comboio'/);
  assert.match(roster, /id: 'patinho', oculto: true/);
  assert.match(roster, /id: 'patomilgrau', nome:/);
  assert.match(html, /Pancadaria Municipal · Pato Branco/);
});

test('Três imagens válidas e atlas com todos os frames dentro dos limites', () => {
  const dimensions = new Map();
  for (const name of ['sprites.png', 'pose.png', 'retrato.png']) {
    const png = readFileSync(dir + name);
    assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    assert.ok(png.length > 2000);
    dimensions.set(name, [png.readUInt32BE(16), png.readUInt32BE(20)]);
  }
  const [width, height] = dimensions.get('sprites.png');
  assert.ok(width >= 1000 && height >= 900);
  assert.equal(skill.id, 'piacaminhao');
  assert.ok(skill.escala > 0);
  for (const state of ['parado', 'andar', 'pular', 'defender', 'normal', 'especial', 'atingido', 'nocaute', 'vitoria', 'rasteira', 'aereo']) {
    const frames = skill.animacoes[state];
    assert.ok(frames?.length, state);
    for (const frame of frames) {
      assert.ok(frame.x >= 0 && frame.y >= 0 && frame.x + frame.largura <= width && frame.y + frame.altura <= height, state);
      assert.ok(frame.pivoX >= 0 && frame.pivoX <= frame.largura && frame.pivoY <= frame.altura, state);
      assert.ok(frame.duracaoMs > 0, state);
    }
  }
  for (const action of ['normal', 'especial', 'rasteira', 'aereo']) {
    assert.ok(skill.animacoes[action].some(frame => frame.contato === true), action);
  }
});

test('Comboio é desenhado, acelera com som próprio e mantém colisões do motor', () => {
  assert.match(effects, /function desenharComboio\(/);
  assert.match(effects, /comboio: \{ speed: 290/);
  assert.match(effects, /hitArea\(this.target/);
  assert.match(main, /tocarMotorCaminhao\(audio\)/);
  assert.match(read('src/audio/motor-caminhao.js'), /createOscillator/);
  assert.match(main, /arte-lutador.js\?v=pia-caminhao-v1/);
  assert.match(html, /municipal\.js\?v=pia-lancamento-v1/);
});

test('Produção mantém indicações e Pix habilitados', () => {
  assert.match(read('src/indicacoes.js'), /const DESTINO = 'https:\/\//);
  assert.doesNotMatch(read('estilo.css'), /PIX DESATIVADO/);
  assert.match(html, /data-key="KeyX"/);
});
