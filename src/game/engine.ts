export type UnitKind = 'knight' | 'archer' | 'dragon';
export type Lane = 0 | 1 | 2;

export interface UnitSpec {
  kind: UnitKind;
  label: string;
  hp: number;
  damage: number;
  speed: number;
  range: number;
  cooldown: number;
}

export const UNIT_SPECS: Record<UnitKind, UnitSpec> = {
  knight: {
    kind: 'knight',
    label: 'Caballero',
    hp: 120,
    damage: 34,
    speed: 10,
    range: 7,
    cooldown: 4.5,
  },
  archer: {
    kind: 'archer',
    label: 'Arquero',
    hp: 65,
    damage: 20,
    speed: 14,
    range: 34,
    cooldown: 2.2,
  },
  dragon: {
    kind: 'dragon',
    label: 'Dragón',
    hp: 190,
    damage: 42,
    speed: 10,
    range: 22,
    cooldown: 9.0,
  },
};

export const UNIT_COOLDOWN: Record<UnitKind, number> = {
  knight: UNIT_SPECS.knight.cooldown,
  archer: UNIT_SPECS.archer.cooldown,
  dragon: UNIT_SPECS.dragon.cooldown,
};

export const SLOT_COST = 2;

export interface AllyUnit {
  id: number;
  kind: UnitKind;
  lane: Lane;
  x: number;
  hp: number;
  maxHp: number;
  atkTimer: number;
}

export interface EnemyUnit {
  id: number;
  lane: Lane;
  x: number;
  hp: number;
  maxHp: number;
  damage: number;
  speed: number;
  atkTimer: number;
  reward: number;
}

export type SlotOutcome = 'slow' | 'firestorm' | 'ready' | 'miss';
export type PowerKind = 'slow' | 'firestorm' | 'ready';

export interface GameState {
  castleHp: number;
  maxCastleHp: number;
  coins: number;
  score: number;
  wave: number;
  elapsed: number;
  spawnTimer: number;
  selectedUnit: UnitKind;
  unitCooldowns: Record<UnitKind, number>;
  powers: Record<PowerKind, number>;
  slowTimer: number;
  burnTimer: number;
  barrierTimer: number;
  allies: AllyUnit[];
  enemies: EnemyUnit[];
  nextId: number;
  gameOver: boolean;
}

export function createInitialState(): GameState {
  return {
    castleHp: 100,
    maxCastleHp: 100,
    coins: 2,
    score: 0,
    wave: 1,
    elapsed: 0,
    spawnTimer: 0.9,
    selectedUnit: 'archer',
    unitCooldowns: { knight: 0, archer: 0, dragon: 0 },
    powers: { slow: 0, firestorm: 0, ready: 0 },
    slowTimer: 0,
    burnTimer: 0,
    barrierTimer: 0,
    allies: [],
    enemies: [],
    nextId: 1,
    gameOver: false,
  };
}

export function summonUnit(state: GameState, lane: Lane, kind: UnitKind = state.selectedUnit): boolean {
  if (state.gameOver || state.unitCooldowns[kind] > 0) return false;
  const spec = UNIT_SPECS[kind];

  state.unitCooldowns[kind] = spec.cooldown;
  state.allies.push({
    id: state.nextId++,
    kind,
    lane,
    x: 9,
    hp: spec.hp,
    maxHp: spec.hp,
    atkTimer: 0,
  });
  return true;
}

export function spawnEnemy(state: GameState, lane: Lane): void {
  const scale = 1 + (state.wave - 1) * 0.18;
  const hp = Math.round(70 * scale);
  state.enemies.push({
    id: state.nextId++,
    lane,
    x: 92,
    hp,
    maxHp: hp,
    damage: Math.round(12 * scale),
    speed: 9 + Math.min(8, state.wave * 0.7),
    atkTimer: 0,
    reward: 15 + state.wave * 5,
  });
}

export function spinSlotMachine(state: GameState, randomFn: () => number = Math.random): SlotOutcome | null {
  if (state.gameOver || state.coins < SLOT_COST) return null;
  state.coins -= SLOT_COST;

  const roll = randomFn();
  // 69% premio repartido equitativamente (23% cada poder) y 31% sin premio
  if (roll < 0.23) {
    state.powers.slow += 1;
    return 'slow';
  }
  if (roll < 0.46) {
    state.powers.firestorm += 1;
    return 'firestorm';
  }
  if (roll < 0.69) {
    state.powers.ready += 1;
    return 'ready';
  }
  return 'miss';
}

export function activatePower(state: GameState, power: PowerKind): boolean {
  if (state.gameOver || state.powers[power] <= 0) return false;
  state.powers[power] -= 1;
  if (power === 'slow') {
    state.slowTimer = 5.0;
  } else if (power === 'firestorm') {
    state.burnTimer = 5.0;
    for (const enemy of state.enemies) {
      enemy.hp -= 35;
    }
  } else if (power === 'ready') {
    state.barrierTimer = 5.0;
  }
  return true;
}

export function stepGame(state: GameState, dt: number, randomFn: () => number = Math.random): void {
  if (state.gameOver) return;

  state.elapsed += dt;
  state.wave = 1 + Math.floor(state.elapsed / 20);
  state.slowTimer = Math.max(0, state.slowTimer - dt);
  state.burnTimer = Math.max(0, state.burnTimer - dt);
  state.barrierTimer = Math.max(0, state.barrierTimer - dt);
  state.unitCooldowns.knight = Math.max(0, state.unitCooldowns.knight - dt);
  state.unitCooldowns.archer = Math.max(0, state.unitCooldowns.archer - dt);
  state.unitCooldowns.dragon = Math.max(0, state.unitCooldowns.dragon - dt);

  if (state.burnTimer > 0) {
    for (const enemy of state.enemies) {
      enemy.hp -= 16 * dt;
    }
  }
  if (state.slowTimer > 0) {
    for (const enemy of state.enemies) {
      enemy.hp -= 12 * dt;
    }
  }

  state.spawnTimer -= dt;
  if (state.spawnTimer <= 0) {
    const lane = Math.min(2, Math.floor(randomFn() * 3)) as Lane;
    spawnEnemy(state, lane);
    state.spawnTimer = Math.max(0.85, 2.5 - state.wave * 0.18);
  }

  for (const ally of state.allies) {
    const spec = UNIT_SPECS[ally.kind];
    ally.atkTimer = Math.max(0, ally.atkTimer - dt);

    const target = state.enemies
      .filter((e) => e.lane === ally.lane && e.x >= ally.x - 2 && e.x - ally.x <= spec.range)
      .sort((a, b) => a.x - b.x)[0];

    if (target) {
      if (ally.atkTimer <= 0) {
        target.hp -= spec.damage;
        ally.atkTimer = 0.85;
      }
    } else {
      ally.x += spec.speed * dt;
      if (ally.x >= 91) {
        ally.hp = 0;
      }
    }
  }

  const speedFactor = state.barrierTimer > 0 ? 0 : state.slowTimer > 0 ? 0.35 : 1.0;

  for (const enemy of state.enemies) {
    enemy.atkTimer = Math.max(0, enemy.atkTimer - dt);

    const blocker = state.allies
      .filter((a) => a.lane === enemy.lane && a.x <= enemy.x + 2 && enemy.x - a.x <= 7)
      .sort((a, b) => b.x - a.x)[0];

    if (blocker) {
      if (enemy.atkTimer <= 0) {
        blocker.hp -= enemy.damage;
        enemy.atkTimer = 0.9;
      }
    } else if (enemy.x <= 7) {
      state.castleHp = Math.max(0, state.castleHp - enemy.damage);
      enemy.hp = 0;
      if (state.castleHp <= 0) {
        state.gameOver = true;
      }
    } else {
      enemy.x -= enemy.speed * speedFactor * dt;
    }
  }

  for (const enemy of state.enemies) {
    if (enemy.hp <= 0 && enemy.x > 7) {
      state.score += enemy.reward;
      state.coins += 1;
    }
  }

  state.allies = state.allies.filter((a) => a.hp > 0);
  state.enemies = state.enemies.filter((e) => e.hp > 0);
}
