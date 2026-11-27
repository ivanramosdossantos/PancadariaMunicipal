// Efeito original de motor diesel acelerando para o Comboio Mil Grau.
// Sintetizado no navegador: nenhum arquivo externo nem rede necessários.
export function tocarMotorCaminhao(audio) {
  if (!audio || audio.state !== 'running') return false;
  const inicio = audio.currentTime + 0.007;
  const duracao = 1.45;
  const master = audio.createGain();
  master.gain.setValueAtTime(0.0001, inicio);
  master.gain.exponentialRampToValueAtTime(0.18, inicio + 0.09);
  master.gain.setValueAtTime(0.18, inicio + 0.75);
  master.gain.exponentialRampToValueAtTime(0.0001, inicio + duracao);
  master.connect(audio.destination);

  const motor = audio.createOscillator();
  motor.type = 'sawtooth';
  motor.frequency.setValueAtTime(43, inicio);
  motor.frequency.exponentialRampToValueAtTime(87, inicio + 0.55);
  motor.frequency.exponentialRampToValueAtTime(117, inicio + 0.92);
  motor.frequency.exponentialRampToValueAtTime(54, inicio + 1.38);
  const filtro = audio.createBiquadFilter();
  filtro.type = 'lowpass';
  filtro.frequency.setValueAtTime(150, inicio);
  filtro.frequency.exponentialRampToValueAtTime(700, inicio + 0.85);
  filtro.frequency.exponentialRampToValueAtTime(125, inicio + duracao);
  motor.connect(filtro).connect(master);
  motor.start(inicio);
  motor.stop(inicio + duracao);

  const subgrave = audio.createOscillator();
  subgrave.type = 'triangle';
  subgrave.frequency.setValueAtTime(33, inicio);
  subgrave.frequency.linearRampToValueAtTime(72, inicio + 0.82);
  subgrave.frequency.linearRampToValueAtTime(35, inicio + 1.38);
  const subGain = audio.createGain();
  subGain.gain.value = 0.38;
  subgrave.connect(subGain).connect(master);
  subgrave.start(inicio);
  subgrave.stop(inicio + duracao);

  // Válvula de ar comprimido na troca de marcha; amostra gerada localmente.
  const sampleRate = audio.sampleRate;
  const count = Math.floor(sampleRate * 0.20);
  const buffer = audio.createBuffer(1, count, sampleRate);
  const data = buffer.getChannelData(0);
  let seed = 19791;
  for (let i = 0; i < count; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    const noise = ((seed >>> 8) / 0xFFFFFF) * 2 - 1;
    data[i] = noise * Math.pow(1 - i / count, 2);
  }
  const valve = audio.createBufferSource();
  valve.buffer = buffer;
  const hiss = audio.createBiquadFilter();
  hiss.type = 'highpass';
  hiss.frequency.value = 850;
  const valveGain = audio.createGain();
  valveGain.gain.value = 0.055;
  valve.connect(hiss).connect(valveGain).connect(audio.destination);
  valve.start(inicio + 0.92);
  valve.stop(inicio + 1.12);
  motor.onended = () => {
    motor.disconnect(); subgrave.disconnect(); filtro.disconnect();
    subGain.disconnect(); master.disconnect(); valve.disconnect();
    hiss.disconnect(); valveGain.disconnect();
  };
  return true;
}
