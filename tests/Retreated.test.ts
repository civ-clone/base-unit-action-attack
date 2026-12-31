import Attack, {
  CombatResultError,
  RetreatResult,
  Retreated as Given,
} from '../Attack';
import Generator from '@civ-clone/core-world-generator/Generator';
import Terrain from '@civ-clone/core-terrain/Terrain';
import World from '@civ-clone/core-world/World';
import CombatResolver from '@civ-clone/core-unit/Rules/CombatResolver';
import { scripted, setUp } from './lib/setUp';
import BattleFought from '../Rules/BattleFought';
import Criterion from '@civ-clone/core-rule/Criterion';
import Damaged from '@civ-clone/core-unit/Rules/Damaged';
import Effect from '@civ-clone/core-rule/Effect';
import { HitPoints } from '@civ-clone/core-unit/Yields';
import Retreated from '../Rules/Retreated';
import Tile from '@civ-clone/core-world/Tile';
import Unit from '@civ-clone/core-unit/Unit';
import { Yield as YieldRule } from '@civ-clone/core-unit/Rules/Yield';
import YieldValue from '@civ-clone/core-yield/Yield';
import { expect } from 'chai';

describe('Attack: retreat', (): void => {
  const battle = (
    decide: (
      attacker: Unit,
      defender: Unit,
      from: Tile,
      to: Tile,
      beyond: Tile
    ) => RetreatResult,
    moves: number = 2
  ) => {
    const context = setUp(),
      { attackerPlayer, defenderPlayer, events, from, ruleRegistry, to } =
        context,
      attacker = context.unit(from, attackerPlayer, 2, 1, moves),
      defender = context.unit(to, defenderPlayer, 1, 1),
      beyond = new Tile(2, 0, new Terrain(), new World(new Generator(3, 1))),
      log =
        (name: string) =>
        (...args: any[]): void => {
          events.push([name, ...args]);
        };

    ruleRegistry.register(
      new YieldRule(
        new Criterion(
          (unit: Unit, unitYield: YieldValue): boolean =>
            unitYield instanceof HitPoints
        ),
        new Effect((unit: Unit, unitYield: YieldValue): void =>
          unitYield.set(4)
        )
      ),
      new CombatResolver(
        new Effect((one: Unit, other: Unit) =>
          decide(one, other, from, to, beyond)
        )
      ),
      new BattleFought(new Effect(log('fought'))),
      new Damaged(new Effect(log('damaged'))),
      new Retreated(new Effect(log('retreated')))
    );

    const action = new Attack(
      from,
      to,
      attacker,
      ruleRegistry,
      context.unitRegistry,
      scripted().rng
    );

    return { ...context, action, attacker, beyond, defender };
  };

  it('should leave an attacker that gets away where it was, with both hurt and nobody defeated', (): void => {
    const { action, attacker, defender, events, from } = battle(
      (attacker, defender, from) => ({
        winner: defender,
        loser: attacker,
        attackerDamage: 3,
        defenderDamage: 1,
        retreat: from,
      })
    );

    action.perform();

    expect(events.map(([name]) => name)).to.deep.equal([
      'retreated',
      'damaged',
      'damaged',
      'moved',
    ]);
    expect(events[0].slice(1)).to.deep.equal([
      attacker,
      defender,
      from,
      action,
    ]);
    expect(events[1].slice(1, 3)).to.deep.equal([defender, attacker]);
    expect(events[2].slice(1, 3)).to.deep.equal([attacker, defender]);
    expect(attacker.tile()).to.equal(from);
    expect([attacker.damage(), defender.damage()]).to.deep.equal([3, 1]);
    expect(attacker.moves().value()).to.equal(1);
  });

  it('should move a defender that gets away to its tile', (): void => {
    const {
      action,
      attacker,
      defender,
      beyond,
      events,
      to,
      defenderPlayer,
      unit,
      unitRegistry,
    } = battle((attacker, defender, from, to, beyond) => ({
      winner: attacker,
      loser: defender,
      attackerDamage: 0,
      defenderDamage: 3,
      retreat: beyond,
    }));

    const other = unit(to, defenderPlayer, 1, 0);

    action.perform();

    expect(events.map(([name]) => name)).to.deep.equal([
      'retreated',
      'damaged',
      'moved',
    ]);
    expect(events[1].slice(1, 3)).to.deep.equal([defender, attacker]);
    expect(defender.tile()).to.equal(beyond);
    expect(unitRegistry.getByTile(beyond)).to.deep.equal([defender]);
    expect(unitRegistry.getByTile(to)).to.deep.equal([other]);
    expect(other.damage()).to.equal(0);
    expect(attacker.damage()).to.equal(0);
    expect(attacker.moves().value()).to.equal(1);
  });

  it('should refuse a result that leaves the one that gets away dead, and change nothing', (): void => {
    const { action, attacker, defender, events } = battle(
      (attacker, defender, from) => ({
        winner: defender,
        loser: attacker,
        attackerDamage: 4,
        defenderDamage: 1,
        retreat: from,
      })
    );

    expect(() => action.perform()).to.throw(CombatResultError);
    expect(events).to.deep.equal([]);
    expect([attacker.damage(), defender.damage()]).to.deep.equal([0, 0]);
    expect(attacker.moves().value()).to.equal(2);
  });

  it('should have the damage, the tile and the moves already as they will be when `Retreated` is processed', (): void => {
    const { action, attacker, beyond, defender, ruleRegistry } = battle(
        (attacker, defender, from, to, beyond) => ({
          winner: attacker,
          loser: defender,
          attackerDamage: 1,
          defenderDamage: 3,
          retreat: beyond,
        }),
        0.5
      ),
      seen: any[] = [];

    ruleRegistry.register(
      new Retreated(
        new Effect((unit: Unit, from: Unit): void => {
          seen.push(
            unit.tile(),
            unit.damage(),
            from.damage(),
            from.moves().value()
          );
        })
      )
    );
    action.perform();

    expect(seen).to.deep.equal([beyond, 3, 1, 0]);
    expect(attacker.moves().value()).to.equal(0);
    expect(defender.destroyed()).to.equal(false);
  });

  it('should refuse a result that has one retreat where it cannot, or leaves the other dead', (): void => {
    const result = (
      winner: Unit,
      loser: Unit,
      retreat: Tile,
      damage: number = 1
    ): RetreatResult => ({
      winner,
      loser,
      attackerDamage: damage,
      defenderDamage: 1,
      retreat,
    });

    [
      battle((one, other, from, to) => result(other, one, to)),
      battle((one, other, from, to) => result(one, other, to)),
      battle((one, other, from) => result(one, other, from)),
      battle((one, other, from, to, beyond) => result(one, other, beyond, 4)),
    ].forEach(({ action, attacker, defender, events }) => {
      expect(() => action.perform()).to.throw(CombatResultError);
      expect(events).to.deep.equal([]);
      expect([attacker.damage(), defender.damage()]).to.deep.equal([0, 0]);
    });
  });

  it('should be given from `Attack` too', (): void => {
    expect(Given).to.equal(Retreated);
  });
});
