import { describe, expect, it } from 'vitest';
import { activatePower, createInitialState, SLOT_COST, spawnEnemy, spinSlotMachine, stepGame, summonUnit } from './engine';

describe('Ember Knights engine', () => {
  it('summons a unit and applies its cooldown', () => {
    const state = createInitialState();
    expect(summonUnit(state, 1, 'knight')).toBe(true);
    expect(state.allies).toHaveLength(1);
    expect(summonUnit(state, 2, 'knight')).toBe(false);
  });

  it('recharges unit after cooldown elapses', () => {
    const state = createInitialState();
    expect(summonUnit(state, 0, 'dragon')).toBe(true);
    expect(summonUnit(state, 1, 'dragon')).toBe(false);
    stepGame(state, 9.5, () => 0);
    expect(summonUnit(state, 1, 'dragon')).toBe(true);
  });

  it('awards score and a gold coin when an orc is defeated', () => {
    const state = createInitialState();
    const startCoins = state.coins;
    summonUnit(state, 0, 'dragon');
    spawnEnemy(state, 0);
    state.enemies[0].x = 20;
    state.enemies[0].hp = 30;

    stepGame(state, 0.1, () => 0);
    expect(state.enemies).toHaveLength(0);
    expect(state.score).toBeGreaterThan(0);
    expect(state.coins).toBe(startCoins + 1);
  });

  it('requires 2 coins to spin slot machine and stores earned power until activated', () => {
    const state = createInitialState();
    state.coins = 1;
    expect(spinSlotMachine(state, () => 0.1)).toBeNull();

    state.coins = SLOT_COST;
    expect(spinSlotMachine(state, () => 0.1)).toBe('slow');
    expect(state.coins).toBe(0);
    expect(state.powers.slow).toBe(1);
    expect(state.slowTimer).toBe(0);

    expect(activatePower(state, 'slow')).toBe(true);
    expect(state.powers.slow).toBe(0);
    expect(state.slowTimer).toBeGreaterThan(0);
  });

  it('triggers gameOver when castle HP reaches zero', () => {
    const state = createInitialState();
    state.castleHp = 10;
    spawnEnemy(state, 2);
    state.enemies[0].x = 6;

    stepGame(state, 0.1, () => 0.5);
    expect(state.castleHp).toBe(0);
    expect(state.gameOver).toBe(true);
  });

  it('holds orcs in place for 5 seconds when barrier power is activated', () => {
    const state = createInitialState();
    spawnEnemy(state, 1);
    const startX = state.enemies[0].x;
    state.powers.ready = 1;

    expect(activatePower(state, 'ready')).toBe(true);
    expect(state.barrierTimer).toBe(5);
    stepGame(state, 1.5, () => 0.5);
    expect(state.enemies[0].x).toBe(startX);
  });

  it('removes allies when they reach the enemy fortress', () => {
    const state = createInitialState();
    summonUnit(state, 0, 'knight');
    state.allies[0].x = 90.5;

    stepGame(state, 0.2, () => 0.5);
    expect(state.allies).toHaveLength(0);
  });

  it('progressively drains orc HP during 5s fire and ice powers', () => {
    const state = createInitialState();
    spawnEnemy(state, 0);
    state.enemies[0].hp = 100;
    state.powers.slow = 1;
    state.powers.firestorm = 1;

    activatePower(state, 'slow');
    stepGame(state, 1.0, () => 0.5);
    expect(state.enemies[0].hp).toBeCloseTo(88, 1);

    activatePower(state, 'firestorm');
    const hpBeforeFire = state.enemies[0].hp;
    stepGame(state, 1.0, () => 0.5);
    expect(state.enemies[0].hp).toBeLessThan(hpBeforeFire);
  });
});
