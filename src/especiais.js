import { FIGHTER_DEFAULT_WIDTH, FighterAttackStrength, FighterAttackType, FighterHurtArea, FighterState } from './constants/fighter.js';
import { SCENE_WIDTH, STAGE_FLOOR } from './constants/stage.js';
import { boxOverlap, getActualBoxDimensions } from './utils/collisions.js';
import { drawParkingCart, drawRoller } from './arte.js?v=pixel-real-v3';

export function hitArea(fighter, box, time, strength, damage, direction) {
  for (const [area, [x, y, width, height]] of Object.entries(fighter.boxes.hurt)) {
    if (!width || !height) continue;
    const target = getActualBoxDimensions(fighter.position, fighter.direction, { x, y, width, height });
    if (!boxOverlap(box, target)) continue;
    fighter.handleAttackHit(time, strength, area || FighterHurtArea.BODY, FighterAttackType.PUNCH,
      { x: Math.max(box.x, target.x) + Math.min(box.width, target.width) / 2,
        y: Math.max(box.y, target.y) + Math.min(box.height, target.height) / 2 },
      { damage, direction });
    return true;
  }
  return false;
}

// O especial do Piá usa três caminhõezinhos unidos por cabos, não veículos de tamanho real.
// Posição e colisão permanecem sob responsabilidade do motor GroundVehicle.
function desenharComboio(context, x, y, direction, phase) {
  context.save();
  context.translate(Math.round(x), Math.round(y));
  context.scale(direction, 1);
  context.imageSmoothingEnabled = false;

  const colors = ['#cc4938', '#dad8ca', '#4174af'];
  const pulse = Math.sin(phase * 0.9);
  // Fumaça de escapamento do primeiro caminhão (simulada; sem imagens externas).
  context.fillStyle = '#96a0ac';
  context.globalAlpha = 0.42;
  for (let i = 0; i < 4; i++) {
    const bx = -4 - i * 10 - phase * 0.45 % 8;
    const by = -31 - i * 8 + Math.sin(phase + i) * 2;
    context.fillRect(Math.round(bx), Math.round(by), 9 + i * 2, 5 + i * 2);
  }
  context.globalAlpha = 1;

  for (let i = 2; i >= 0; i--) {
    const offset = -i * 48;
    // Cordas entre os caminhões devem continuar visíveis durante o movimento.
    if (i < 2) {
      context.strokeStyle = '#f0ca6a';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(offset - 22, -10);
      context.lineTo(offset - 25, -9 + pulse);
      context.stroke();
    }
    context.save();
    context.translate(offset, Math.round(Math.sin(phase + i) * 1.3));
    context.fillStyle = '#1b2233';
    context.fillRect(-24, -8, 46, 6);
    context.fillStyle = colors[i];
    context.fillRect(-23, -31, 28, 23);
    context.fillRect(5, -23, 18, 15);
    context.fillStyle = '#1e344d';
    context.fillRect(9, -20, 10, 8);
    context.fillStyle = '#f8db85';
    context.fillRect(19, -12, 4, 3);
    context.fillStyle = '#e3eaf1';
    context.fillRect(-20, -27, 21, 3);
    context.fillStyle = '#0c1623';
    for (const wheel of [-12, 13]) {
      context.beginPath();
      context.arc(wheel, -6, 5.5, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#a9b4c8';
      context.fillRect(wheel - 2, -8, 4, 4);
      context.fillStyle = '#0c1623';
    }
    context.restore();
  }
  context.restore();
}

const vehicles = {
  asfalto: { speed: 224, height: 48, reach: 35, damage: 34, life: 2, draw: drawRoller },
  fiscalizacao: { speed: 335, height: 28, reach: 24, damage: 23, life: 1.45, draw: drawParkingCart },
  comboio: { speed: 290, height: 36, reach: 25, damage: 27, life: 1.32, draw: desenharComboio },
};

export class GravelCandySpecial {
  constructor(owner, time, entities) {
    this.entities = entities;
    this.target = owner.opponent;
    this.direction = owner.direction;
    this.origin = { x: owner.position.x + 34 * this.direction, y: owner.position.y - 62 };
    this.move = owner.profile.arremesso;
    this.age = 0;
    this.candies = this.move.delays.map(delay => ({ delay, impact: null }));
    const head = this.target.boxes.hurt[FighterHurtArea.HEAD];
    const targetY = this.target.position.y + (head ? head[1] + head[3] / 2 : -65);
    const distance = Math.max(30, Math.min(210, (this.target.position.x - this.origin.x) * this.direction));
    const flightTime = distance / this.move.speed;
    this.velocityY = (targetY - this.origin.y - this.move.gravity * flightTime ** 2 / 2) / flightTime;
  }

  position(elapsed) {
    return {
      x: this.origin.x + this.direction * this.move.speed * elapsed,
      y: this.origin.y + this.velocityY * elapsed + this.move.gravity * elapsed ** 2 / 2,
    };
  }

  update(time) {
    this.age += time.secondsPassed;
    for (const candy of this.candies) {
      const elapsed = this.age - candy.delay;
      if (elapsed < 0 || elapsed > this.move.duration || candy.impact) continue;
      const point = this.position(elapsed);
      const previous = this.position(Math.max(0, elapsed - time.secondsPassed));
      const box = {
        x: Math.min(previous.x, point.x) - 4,
        y: Math.min(previous.y, point.y) - 4,
        width: Math.abs(point.x - previous.x) + 8,
        height: Math.abs(point.y - previous.y) + 8,
      };
      const hit = hitArea(this.target, box, time, FighterAttackStrength.LIGHT, this.move.damage, this.direction);
      if (hit || point.y >= STAGE_FLOOR) {
        candy.impact = { x: point.x, y: Math.min(point.y, STAGE_FLOOR), start: this.age };
      }
    }
    if (this.age > this.move.duration + this.move.delays.at(-1) + 0.2) this.entities.remove(this);
  }

  draw(context, camera) {
    for (const candy of this.candies) {
      const elapsed = this.age - candy.delay;
      if (elapsed < 0) continue;
      if (candy.impact) {
        const age = this.age - candy.impact.start;
        if (age > 0.18) continue;
        const x = Math.round(candy.impact.x - camera.position.x);
        const y = Math.round(candy.impact.y - camera.position.y);
        context.save();
        context.globalAlpha = 1 - age / 0.18;
        context.fillStyle = '#dce6ee';
        for (const direction of [-1, 1]) {
          context.fillRect(x + direction * Math.round(3 + age * 48), y - Math.round(4 + age * 32), 3, 3);
          context.fillRect(x + direction * Math.round(2 + age * 30), y + Math.round(age * 25), 2, 2);
        }
        context.restore();
        continue;
      }
      if (elapsed > this.move.duration) continue;
      const point = this.position(elapsed);
      context.save();
      context.translate(Math.round(point.x - camera.position.x), Math.round(point.y - camera.position.y));
      context.fillStyle = '#4c5568';
      context.fillRect(-8, -2, 3, 4);
      context.fillRect(5, -2, 3, 4);
      context.fillStyle = '#adb7c4';
      context.strokeStyle = '#202b3c';
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(-4, -2);
      context.lineTo(0, -4);
      context.lineTo(5, -1);
      context.lineTo(3, 4);
      context.lineTo(-3, 3);
      context.closePath();
      context.fill();
      context.stroke();
      context.fillStyle = '#edf4fa';
      context.fillRect(-2, -2, 3, 2);
      context.restore();
    }
  }
}

export class GroundVehicle {
  constructor(owner, time, entities) {
    this.entities = entities;
    this.target = owner.opponent;
    this.direction = owner.direction;
    this.vehicle = vehicles[owner.profile.veiculo];
    this.x = owner.position.x - 62 * owner.direction;
    this.age = 0;
    this.connected = false;
  }

  update(time) {
    const previous = this.x;
    this.age += time.secondsPassed;
    const { speed, height, reach, damage, life } = this.vehicle;
    this.x += this.direction * speed * time.secondsPassed;
    const box = { x: Math.min(previous, this.x) - reach, y: STAGE_FLOOR - height,
      width: Math.abs(this.x - previous) + 2 * reach, height };
    if (!this.connected) this.connected = hitArea(this.target, box, time, FighterAttackStrength.HEAVY, damage, this.direction);
    if (this.age > life) this.entities.remove(this);
  }

  draw(context, camera) {
    this.vehicle.draw(context, this.x - camera.position.x, STAGE_FLOOR - camera.position.y, this.direction, this.age * 9);
  }
}

export class WaveSpecial {
  constructor(owner, time, entities) {
    this.entities = entities;
    this.target = owner.opponent;
    this.direction = owner.direction;
    this.origin = { x: owner.position.x + 25 * owner.direction, y: owner.position.y - 44 };
    this.age = 0;
    const { delays = [0, 0.12, 0.24], damage = 9, speed = 218, duration = 0.55, height = 40,
      tint = '#b6ffe8', forte = false } = owner.profile.onda ?? {};
    this.waves = delays.map(delay => ({ delay, connected: false }));
    this.damage = damage;
    this.speed = speed;
    this.tint = tint;
    this.duration = duration;
    this.height = height;
    this.strength = forte ? FighterAttackStrength.HEAVY : FighterAttackStrength.LIGHT;
    this.life = duration + delays.at(-1);
  }

  update(time) {
    this.age += time.secondsPassed;
    for (const wave of this.waves) {
      const elapsed = this.age - wave.delay;
      if (elapsed < 0 || elapsed > this.duration || wave.connected) continue;
      const x = this.origin.x + elapsed * this.speed * this.direction;
      wave.connected = hitArea(this.target, { x: x - 13, y: this.origin.y - this.height / 2, width: 26, height: this.height },
        time, this.strength, this.damage, this.direction);
    }
    if (this.age > this.life) this.entities.remove(this);
  }

  draw(context, camera) {
    context.save();
    for (const wave of this.waves) {
      const elapsed = this.age - wave.delay;
      if (elapsed < 0 || elapsed > this.duration) continue;
      const x = this.origin.x + elapsed * this.speed * this.direction - camera.position.x;
      const y = this.origin.y - camera.position.y;
      context.globalAlpha = 1 - elapsed;
      context.strokeStyle = this.tint;
      context.lineWidth = 2.1;
      for (const radius of [9, 14, 20]) {
        context.beginPath();
        const angle = this.direction === 1 ? 0 : Math.PI;
        context.arc(x, y, radius * this.height / 40 + elapsed * 10, angle - 0.95, angle + 0.95);
        context.stroke();
      }
    }
    context.restore();
  }
}

export class LungeSpecial {
  constructor(owner, time, entities) {
    this.owner = owner;
    this.target = owner.opponent;
    this.entities = entities;
    this.direction = owner.direction;
    this.move = owner.profile.investida;
    this.age = 0;
    this.connected = false;
  }

  update(time, camera) {
    const { owner, target, direction, move } = this;
    this.age += time.secondsPassed;
    const elapsed = this.age - move.delay;
    if (owner.currentState !== FighterState.SPECIAL_1_HEAVY || elapsed >= move.duration) {
      owner.specialDashing = false;
      this.entities.remove(this);
      return;
    }
    if (elapsed < 0 || this.connected) return;
    owner.specialDashing = true;
    const wall = camera.position.x + (direction > 0 ? SCENE_WIDTH - FIGHTER_DEFAULT_WIDTH : FIGHTER_DEFAULT_WIDTH);
    const room = Math.min((target.position.x - owner.position.x) * direction - 31, (wall - owner.position.x) * direction);
    owner.position.x += direction * Math.min(move.speed * time.secondsPassed, Math.max(0, room));
    const box = getActualBoxDimensions(owner.position, direction, { x: 10, y: -72, width: 44, height: 51 });
    this.connected = hitArea(target, box, time, FighterAttackStrength.HEAVY, move.damage, direction);
    if (this.connected) owner.specialDashing = false;
  }

  draw(context, camera) {
    if (!this.owner.specialDashing) return;
    const x = this.owner.position.x - camera.position.x;
    const y = this.owner.position.y - camera.position.y;
    context.save();
    context.globalAlpha = 0.65;
    context.fillStyle = this.move.tint;
    for (let i = 0; i < 3; i++) context.fillRect(x - this.direction * (35 + i * 6), y - 22 - i * 12, 16, 2);
    context.restore();
  }
}
