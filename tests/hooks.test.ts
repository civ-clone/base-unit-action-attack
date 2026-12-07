import { scripted, setUp } from './lib/setUp';
import Attack from '../Attack';
import AttackRolls from '../Rules/AttackRolls';
import BattleStrength from '../Rules/BattleStrength';
import CombatResolver from '@civ-clone/core-unit/Rules/CombatResolver';
import Effect from '@civ-clone/core-rule/Effect';
import Unit from '@civ-clone/core-unit/Unit';
import { Attack as AttackYield, Defence } from '@civ-clone/core-unit/Yields';
import { expect } from 'chai';

describe('Attack: BattleStrength and AttackRolls', (): void => {
  describe('BattleStrength', (): void => {
    it('should change the strengths of the battle, not which unit defends', (): void => {
      const {
          attackerPlayer,
          defenderPlayer,
          events,
          from,
          ruleRegistry,
          to,
          unit,
          unitRegistry,
        } = setUp(),
        attacker = unit(from, attackerPlayer, 1, 1),
        weak = unit(to, defenderPlayer, 1, 1),
        strong = unit(to, defenderPlayer, 1, 2),
        seen: [Unit, number, number][] = [];

      ruleRegistry.register(
        new BattleStrength(
          new Effect(
            (
              by: Unit,
              against: Unit,
              attack: AttackYield,
              defence: Defence
            ): void => {
              seen.push([against, attack.value(), defence.value()]);

              defence.set(0.1);
            }
          )
        )
      );

      // 1 × 0.5 ≥ 0.1 × 0.9: the stronger unit still defends, but at the battle's strength, and loses.
      new Attack(
        from,
        to,
        attacker,
        ruleRegistry,
        unitRegistry,
        scripted(0.5, 0.9).rng
      ).perform();

      expect(seen).to.deep.equal([[strong, 1, 2]]);
      expect(events[0]).to.deep.equal(['defeated', strong, attacker]);
      expect(weak.destroyed()).to.false;
    });

    it('should give a `CombatResolver` the strengths it leaves', (): void => {
      const {
          attackerPlayer,
          defenderPlayer,
          from,
          ruleRegistry,
          to,
          unit,
          unitRegistry,
        } = setUp(),
        attacker = unit(from, attackerPlayer, 1, 1),
        defender = unit(to, defenderPlayer, 1, 1),
        resolved: number[] = [];

      ruleRegistry.register(
        new BattleStrength(
          new Effect((by: Unit, against: Unit, attack: AttackYield): void => {
            attack.set(3);
          })
        ),
        new CombatResolver(
          new Effect(
            (
              by: Unit,
              against: Unit,
              attack: AttackYield,
              defence: Defence
            ) => {
              resolved.push(attack.value(), defence.value());

              return {
                winner: by,
                loser: against,
                attackerDamage: 0,
                defenderDamage: 0,
              };
            }
          )
        )
      );

      new Attack(
        from,
        to,
        attacker,
        ruleRegistry,
        unitRegistry,
        scripted().rng
      ).perform();

      expect(resolved).to.deep.equal([3, 1]);
      expect(defender.destroyed()).to.false; // `Defeated` here only logs.
    });
  });

  describe('AttackRolls', (): void => {
    const rolls = (count: number | undefined) =>
      new AttackRolls(new Effect((): number | undefined => count));

    it('should win only when the attacker wins every roll asked for', (): void => {
      const {
          attackerPlayer,
          defenderPlayer,
          events,
          from,
          ruleRegistry,
          to,
          unit,
          unitRegistry,
        } = setUp(),
        attacker = unit(from, attackerPlayer, 1, 1),
        defender = unit(to, defenderPlayer, 1, 1),
        { draws, rng } = scripted(0.6, 0.5, 0.7, 0.6);

      ruleRegistry.register(rolls(2));

      new Attack(from, to, attacker, ruleRegistry, unitRegistry, rng).perform();

      expect(draws).to.deep.equal([0.6, 0.5, 0.7, 0.6]);
      expect(events).to.deep.equal([
        ['defeated', defender, attacker],
        ['moved', attacker, 0],
      ]);
    });

    it('should lose when the attacker loses a later roll', (): void => {
      const {
          attackerPlayer,
          defenderPlayer,
          events,
          from,
          ruleRegistry,
          to,
          unit,
          unitRegistry,
        } = setUp(),
        attacker = unit(from, attackerPlayer, 1, 1),
        defender = unit(to, defenderPlayer, 1, 1),
        { draws, rng } = scripted(0.6, 0.5, 0.4, 0.6);

      ruleRegistry.register(rolls(2));

      new Attack(from, to, attacker, ruleRegistry, unitRegistry, rng).perform();

      expect(draws).to.deep.equal([0.6, 0.5, 0.4, 0.6]);
      expect(events).to.deep.equal([
        ['defeated', attacker, defender],
        ['moved', attacker, 1],
      ]);
    });

    it('should stop rolling at the first roll the attacker loses', (): void => {
      const {
          attackerPlayer,
          defenderPlayer,
          events,
          from,
          ruleRegistry,
          to,
          unit,
          unitRegistry,
        } = setUp(),
        attacker = unit(from, attackerPlayer, 1, 1),
        defender = unit(to, defenderPlayer, 1, 1),
        { draws, rng } = scripted(0.4, 0.6);

      ruleRegistry.register(rolls(3));

      new Attack(from, to, attacker, ruleRegistry, unitRegistry, rng).perform();

      expect(draws).to.deep.equal([0.4, 0.6]);
      expect(events[0]).to.deep.equal(['defeated', attacker, defender]);
    });

    it('should take the largest answer and ignore those that are not numbers', (): void => {
      const {
          attackerPlayer,
          defenderPlayer,
          from,
          ruleRegistry,
          to,
          unit,
          unitRegistry,
        } = setUp(),
        attacker = unit(from, attackerPlayer, 1, 1),
        { draws, rng } = scripted(0.6, 0.5, 0.6, 0.5, 0.6, 0.5);

      unit(to, defenderPlayer, 1, 1);

      ruleRegistry.register(rolls(2), rolls(undefined), rolls(NaN), rolls(3));

      new Attack(from, to, attacker, ruleRegistry, unitRegistry, rng).perform();

      expect(draws.length).to.equal(6);
    });

    it('should still make one roll when every answer is below 1', (): void => {
      const {
          attackerPlayer,
          defenderPlayer,
          events,
          from,
          ruleRegistry,
          to,
          unit,
          unitRegistry,
        } = setUp(),
        attacker = unit(from, attackerPlayer, 1, 1),
        defender = unit(to, defenderPlayer, 1, 1),
        { draws, rng } = scripted(0.4, 0.6);

      ruleRegistry.register(rolls(0), rolls(-2));

      new Attack(from, to, attacker, ruleRegistry, unitRegistry, rng).perform();

      expect(draws).to.deep.equal([0.4, 0.6]);
      expect(events[0]).to.deep.equal(['defeated', attacker, defender]);
    });

    it('should not be asked when a `CombatResolver` decides the battle', (): void => {
      const {
          attackerPlayer,
          defenderPlayer,
          from,
          ruleRegistry,
          to,
          unit,
          unitRegistry,
        } = setUp(),
        attacker = unit(from, attackerPlayer, 1, 1),
        asked: number[] = [];

      unit(to, defenderPlayer, 1, 1);

      ruleRegistry.register(
        new AttackRolls(
          new Effect((): number => {
            asked.push(1);

            return 2;
          })
        ),
        new CombatResolver(
          new Effect((by: Unit, against: Unit) => ({
            winner: by,
            loser: against,
            attackerDamage: 0,
            defenderDamage: 0,
          }))
        )
      );

      new Attack(
        from,
        to,
        attacker,
        ruleRegistry,
        unitRegistry,
        scripted().rng
      ).perform();

      expect(asked).to.deep.equal([]);
    });
  });

  describe('an attack of 0', (): void => {
    it('should lose, even against a defence of 0, after drawing its roll', (): void => {
      const {
          attackerPlayer,
          defenderPlayer,
          events,
          from,
          ruleRegistry,
          to,
          unit,
          unitRegistry,
        } = setUp(),
        attacker = unit(from, attackerPlayer, 0, 1),
        defender = unit(to, defenderPlayer, 1, 0),
        { draws, rng } = scripted(0.9, 0.1);

      new Attack(from, to, attacker, ruleRegistry, unitRegistry, rng).perform();

      expect(draws).to.deep.equal([0.9, 0.1]);
      expect(events[0]).to.deep.equal(['defeated', attacker, defender]);
    });
  });
});
