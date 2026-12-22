import { scripted, setUp } from './lib/setUp';
import Attack, { BattleFought as Given } from '../Attack';
import AttackRolls from '../Rules/AttackRolls';
import BattleFought from '../Rules/BattleFought';
import BattleStrength from '../Rules/BattleStrength';
import CombatResolver from '@civ-clone/core-unit/Rules/CombatResolver';
import Defeated from '@civ-clone/core-unit/Rules/Defeated';
import Effect from '@civ-clone/core-rule/Effect';
import High from '@civ-clone/core-rule/Priorities/High';
import Criterion from '@civ-clone/core-rule/Criterion';
import { HitPoints } from '@civ-clone/core-unit/Yields';
import Unit from '@civ-clone/core-unit/Unit';
import { Yield as YieldRule } from '@civ-clone/core-unit/Rules/Yield';
import YieldValue from '@civ-clone/core-yield/Yield';
import { expect } from 'chai';

describe('Attack: BattleFought', (): void => {
  const listen = (
    ruleRegistry: ReturnType<typeof setUp>['ruleRegistry'],
    seen: [string, Unit, Unit, ...any[]][]
  ): void =>
    ruleRegistry.register(
      new BattleFought(
        new Effect(
          (
            winner: Unit,
            loser: Unit,
            action: Attack,
            attack: number,
            defence: number
          ): void => {
            seen.push([
              'fought',
              winner,
              loser,
              action.unit(),
              loser.destroyed(),
              winner.moves().value(),
              winner.damage(),
              attack,
              defence,
            ]);
          }
        )
      ),
      // `High`, as a game's destroying rule is: `BattleFought` still comes first.
      new Defeated(
        new High(),
        new Effect((loser: Unit, winner: Unit): void => {
          seen.push(['defeated', loser, winner]);

          loser.destroy(winner.player());
        })
      )
    );

  it('should change nothing in a battle with no BattleFought rule: the same rolls, the same result, the same moves', (): void => {
    const run = (withRule: boolean) => {
      const {
          attackerPlayer,
          defenderPlayer,
          from,
          ruleRegistry,
          to,
          unit,
          unitRegistry,
        } = setUp(),
        attacker = unit(from, attackerPlayer, 2, 1),
        defender = unit(to, defenderPlayer, 1, 1),
        seen: [string, Unit, Unit, ...any[]][] = [],
        rolls = scripted(0.9, 0.1);

      if (withRule) {
        listen(ruleRegistry, seen);
      } else {
        ruleRegistry.register(
          new Defeated(
            new High(),
            new Effect((loser: Unit, winner: Unit): void => {
              seen.push(['defeated', loser, winner]);

              loser.destroy(winner.player());
            })
          )
        );
      }

      new Attack(
        from,
        to,
        attacker,
        ruleRegistry,
        unitRegistry,
        rolls.rng
      ).perform();

      return [
        seen.filter(([what]) => what === 'defeated').length,
        defender.destroyed(),
        attacker.destroyed(),
        attacker.moves().value(),
        rolls.draws.length,
      ];
    };

    expect(run(false)).to.deep.equal(run(true));
    // The defender was defeated once, either way.
    expect(run(false)[0]).to.equal(1);
  });

  it('should be processed for a winning attacker before the defender is defeated', (): void => {
    const {
        attackerPlayer,
        defenderPlayer,
        from,
        ruleRegistry,
        to,
        unit,
        unitRegistry,
      } = setUp(),
      attacker = unit(from, attackerPlayer, 2, 1),
      defender = unit(to, defenderPlayer, 1, 1),
      seen: [string, Unit, Unit, ...any[]][] = [];

    listen(ruleRegistry, seen);

    new Attack(
      from,
      to,
      attacker,
      ruleRegistry,
      unitRegistry,
      scripted(0.9, 0.1).rng
    ).perform();

    expect(seen).to.deep.equal([
      ['fought', attacker, defender, attacker, false, 1, 0, 2, 1],
      ['defeated', defender, attacker],
    ]);
  });

  it('should be processed for a winning defender before the attacker is defeated', (): void => {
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
      defender = unit(to, defenderPlayer, 1, 2),
      seen: [string, Unit, Unit, ...any[]][] = [];

    listen(ruleRegistry, seen);

    new Attack(
      from,
      to,
      attacker,
      ruleRegistry,
      unitRegistry,
      scripted(0.1, 0.9).rng
    ).perform();

    expect(seen).to.deep.equal([
      ['fought', defender, attacker, attacker, false, 1, 0, 1, 2],
      ['defeated', attacker, defender],
    ]);
  });

  it('should be given by the module `Attack` is in', (): void => {
    expect(Given).to.equal(BattleFought);
  });

  it('should be processed once for a battle lost on a later roll', (): void => {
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
      seen: [string, Unit, Unit, ...any[]][] = [];

    listen(ruleRegistry, seen);
    ruleRegistry.register(new AttackRolls(new Effect((): number => 2)));

    // The first roll won, the second lost.
    new Attack(
      from,
      to,
      attacker,
      ruleRegistry,
      unitRegistry,
      scripted(0.9, 0.1, 0.1, 0.9).rng
    ).perform();

    expect(seen.map(([kind]) => kind)).to.deep.equal(['fought', 'defeated']);
    expect(seen[0][1]).to.equal(defender);
  });

  it("should be processed for a `CombatResolver`'s result, with the winner's damage already taken", (): void => {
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
      seen: [string, Unit, Unit, ...any[]][] = [];

    listen(ruleRegistry, seen);

    ruleRegistry.register(
      new YieldRule(
        new Criterion(
          (unit: Unit, unitYield: YieldValue): boolean =>
            unitYield instanceof HitPoints
        ),
        new Effect((unit: Unit, unitYield: YieldValue): void =>
          unitYield.set(10)
        )
      ),
      new CombatResolver(
        new Effect((by: Unit, against: Unit) => ({
          winner: against,
          loser: by,
          attackerDamage: 0,
          defenderDamage: 3,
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

    expect(seen).to.deep.equal([
      ['fought', defender, attacker, attacker, false, 1, 3, 1, 1],
      ['defeated', attacker, defender],
    ]);
  });

  it('should be given the strengths the roll was fought at: after `BattleStrength`, the attack times the moves', (): void => {
    const {
        attackerPlayer,
        defenderPlayer,
        from,
        ruleRegistry,
        to,
        unit,
        unitRegistry,
      } = setUp(),
      attacker = unit(from, attackerPlayer, 4, 1),
      defender = unit(to, defenderPlayer, 1, 3),
      seen: [string, Unit, Unit, ...any[]][] = [];

    listen(ruleRegistry, seen);
    ruleRegistry.register(
      // A handicap halving the attack, as Civ1's easiest levels do.
      new BattleStrength(
        new Effect((by: Unit, against: Unit, attack): void =>
          attack.set(attack.value() / 2)
        )
      )
    );
    attacker.moves().set(0.5);

    new Attack(
      from,
      to,
      attacker,
      ruleRegistry,
      unitRegistry,
      scripted(0.1, 0.9).rng
    ).perform();

    expect(seen[0].slice(-2)).to.deep.equal([1, 3]);
  });

  it("should be given a `CombatResolver`'s own strengths where its result has them", (): void => {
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
      seen: [string, Unit, Unit, ...any[]][] = [];

    unit(to, defenderPlayer, 1, 1);
    listen(ruleRegistry, seen);
    ruleRegistry.register(
      new CombatResolver(
        new Effect((by: Unit, against: Unit) => ({
          winner: by,
          loser: against,
          attackerDamage: 0,
          defenderDamage: 0,
          attack: 6,
          defence: 2,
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

    expect(seen[0].slice(-2)).to.deep.equal([6, 2]);
  });

  it("should not be processed for a `CombatResolver`'s result `Attack` refuses", (): void => {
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
      seen: [string, Unit, Unit, ...any[]][] = [];

    listen(ruleRegistry, seen);

    ruleRegistry.register(
      new CombatResolver(
        new Effect(() => ({
          winner: attacker,
          loser: attacker,
          attackerDamage: 0,
          defenderDamage: 0,
        }))
      )
    );

    expect((): void =>
      new Attack(
        from,
        to,
        attacker,
        ruleRegistry,
        unitRegistry,
        scripted().rng
      ).perform()
    ).to.throw();
    expect(seen).to.deep.equal([]);
    expect(defender.destroyed()).to.false;
  });
});
