// Efeitos vocais arcade originais para personagens sem arquivos de voz MP3.
// Web Audio: funciona offline e mantém o áudio dentro de um único AudioContext.
// Cada evento é [timbre, inicio(s), duracao(s), frequenciaInicial, frequenciaFinal, volume].
const FRASES = Object.freeze({
  patomilgrau: {
    selecao: [
      ['quack', 0.00, 0.25, 350, 170, 0.28],
      ['quack', 0.30, 0.19, 390, 240, 0.22],
      ['brilho', 0.46, 0.30, 660, 990, 0.11],
    ],
    especial: [
      ['vento', 0.00, 0.28, 360, 1260, 0.16],
      ['quack', 0.13, 0.33, 420, 115, 0.30],
      ['impacto', 0.35, 0.25, 520, 130, 0.20],
    ],
    vitoria: [
      ['brilho', 0.00, 0.20, 440, 660, 0.14],
      ['brilho', 0.22, 0.20, 550, 830, 0.14],
      ['brilho', 0.44, 0.41, 660, 1020, 0.17],
      ['quack', 0.74, 0.27, 410, 260, 0.19],
    ],
  },
  piacaminhao: {
    selecao: [
      ['motor', 0.00, 0.42, 65, 125, 0.23],
      ['buzina', 0.46, 0.27, 165, 170, 0.16],
    ],
    especial: [
      ['buzina', 0.00, 0.47, 155, 167, 0.19],
      ['ar', 0.45, 0.31, 1100, 680, 0.10],
      ['motor', 0.64, 0.50, 70, 180, 0.12],
    ],
    vitoria: [
      ['buzina', 0.00, 0.22, 165, 175, 0.15],
      ['buzina', 0.30, 0.23, 195, 205, 0.15],
      ['buzina', 0.62, 0.51, 245, 240, 0.19],
      ['ar', 1.00, 0.30, 900, 450, 0.09],
    ],
  },
});

function programarEnvelope(param, inicio, duracao, volume) {
  param.setValueAtTime(0.0001, inicio);
  param.linearRampToValueAtTime(volume, inicio + Math.min(0.045, duracao * 0.22));
  param.setValueAtTime(volume, inicio + duracao * 0.52);
  param.exponentialRampToValueAtTime(0.0001, inicio + duracao);
}

export function tocarSomArcade(audio, id, momento, atraso = 0, aoTerminar = () => {}) {
  const eventos = FRASES[id]?.[momento];
  if (!eventos || !audio || audio.state !== 'running') return null;

  const inicio = audio.currentTime + Math.max(0.009, atraso);
  const saida = audio.createGain();
  saida.gain.value = 0.56;
  saida.connect(audio.destination);
  const fontes = [];
  const nos = [saida];
  let encerrado = false;
  const ultimo = Math.max(...eventos.map(([, t, duracao]) => t + duracao)) + 0.04;

  function oscilador(tipo, quando, duracao, inicioHz, finalHz, volume, filtroHz = 0) {
    const osc = audio.createOscillator();
    osc.type = tipo;
    osc.frequency.setValueAtTime(Math.max(20, inicioHz), quando);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, finalHz), quando + duracao);
    const gain = audio.createGain();
    programarEnvelope(gain.gain, quando, duracao, volume);
    if (filtroHz) {
      const filtro = audio.createBiquadFilter();
      filtro.type = 'lowpass';
      filtro.frequency.value = filtroHz;
      osc.connect(filtro).connect(gain);
      nos.push(filtro);
    } else osc.connect(gain);
    gain.connect(saida);
    fontes.push(osc);
    nos.push(osc, gain);
    osc.start(quando);
    osc.stop(quando + duracao + 0.005);
  }

  function ruido(quando, duracao, volume, freq, tipo) {
    const tamanho = Math.ceil(audio.sampleRate * duracao);
    const buffer = audio.createBuffer(1, tamanho, audio.sampleRate);
    const dados = buffer.getChannelData(0);
    let seed = 92647;
    for (let i = 0; i < tamanho; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
      dados[i] = ((seed >>> 8) / 0xffffff) * 2 - 1;
    }
    const fonte = audio.createBufferSource();
    fonte.buffer = buffer;
    const filtro = audio.createBiquadFilter();
    filtro.type = tipo;
    filtro.frequency.value = freq;
    const gain = audio.createGain();
    programarEnvelope(gain.gain, quando, duracao, volume);
    fonte.connect(filtro).connect(gain).connect(saida);
    nos.push(fonte, filtro, gain);
    fontes.push(fonte);
    fonte.start(quando);
    fonte.stop(quando + duracao);
  }

  for (const [timbre, t, duracao, de, ate, volume] of eventos) {
    const quando = inicio + t;
    if (timbre === 'quack') {
      // A modulação rápida da fundamental produz uma bicada vocal caricata.
      oscilador('sawtooth', quando, duracao, de, ate, volume, 1220);
      oscilador('square', quando + 0.015, duracao * 0.84, de * 0.5, ate * 0.5, volume * 0.24, 520);
    } else if (timbre === 'buzina') {
      oscilador('sawtooth', quando, duracao, de, ate, volume * 0.73, 880);
      oscilador('triangle', quando, duracao, de * 1.5, ate * 1.5, volume * 0.60, 1050);
    } else if (timbre === 'motor') {
      oscilador('sawtooth', quando, duracao, de, ate, volume, 650);
      oscilador('triangle', quando, duracao, de * 0.50, ate * 0.50, volume * 0.42, 350);
    } else if (timbre === 'impacto') {
      oscilador('square', quando, duracao, de, ate, volume, 900);
      ruido(quando, Math.min(duracao, 0.16), volume * 0.35, 950, 'highpass');
    } else if (timbre === 'brilho') {
      oscilador('triangle', quando, duracao, de, ate, volume);
      oscilador('sine', quando, duracao * 0.9, de * 2, ate * 2, volume * 0.22);
    } else if (timbre === 'vento') {
      ruido(quando, duracao, volume, 730, 'highpass');
    } else if (timbre === 'ar') {
      ruido(quando, duracao, volume, 1100, 'highpass');
    }
  }

  const relogio = audio.createBufferSource();
  relogio.buffer = audio.createBuffer(1, 1, audio.sampleRate);
  relogio.connect(saida);
  nos.push(relogio);
  function limpar() {
    for (const no of nos) try { no.disconnect(); } catch { /* desconectado */ }
  }
  relogio.onended = () => {
    if (encerrado) return;
    encerrado = true;
    limpar();
    aoTerminar();
  };
  relogio.start(inicio + ultimo);

  return {
    parar() {
      if (encerrado) return;
      encerrado = true;
      relogio.onended = null;
      const agora = audio.currentTime;
      saida.gain.cancelScheduledValues(agora);
      saida.gain.setTargetAtTime(0, agora, 0.007);
      for (const fonte of fontes) try { fonte.stop(agora + 0.025); } catch { /* ja terminou */ }
      try { relogio.stop(agora + 0.025); } catch { /* ja terminou */ }
      // Os nos serao desconectados depois do fade curto pelo fim das fontes.
      for (const fonte of fontes) fonte.onended = limpar;
    },
  };
}
