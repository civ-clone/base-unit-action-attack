import {
  RuleRegistry,
  instance as ruleRegistryInstance,
} from '@civ-clone/core-rule/RuleRegistry';
import {
  UnitRegistry,
  instance as unitRegistryInstance,
} from '@civ-clone/core-unit/UnitRegistry';
import Action from '@civ-clone/core-unit/Action';
import AttackRolls from './Rules/AttackRolls';
import BattleFought from './Rules/BattleFought';
import BattleStrength from './Rules/BattleStrength';
import CombatResolver, {
  CombatResult,
} from '@civ-clone/core-unit/Rules/CombatResolver';
import Damaged from '@civ-clone/core-unit/Rules/Damaged';
import Defeated from '@civ-clone/core-unit/Rules/Defeated';
import DefenderRank from '@civ-clone/core-unit/Rules/DefenderRank';
import Moved from '@civ-clone/core-unit/Rules/Moved';
import Retreated from './Rules/Retreated';
import Unopposed from './Rules/Unopposed';
import Tile from '@civ-clone/core-world/Tile';
import Unit from '@civ-clone/core-unit/Unit';
import { instance as rngInstance } from '@civ-clone/core-random';
import strength from '@civ-clone/core-unit/strength';

// Given here too, so a package can find the rule type through a module every release has, without importing one that
//  older releases lack.
export { BattleFought, Retreated, Unopposed };

/**
 * A `CombatResolver`'s result where the loser gets away to `retreat` with what the damage leaves of it, instead of being
 *  destroyed. An attacker's is the tile it attacked from.
 */
export interface RetreatResult extends CombatResult {
  retreat?: Tile;
}

/**
 * A `CombatResolver` gave a result `Attack` can't apply: a bug in the ruleset, not something a player did.
 */
export class CombatResultError extends Error {}

export class Attack extends Action {
  static readonly transient = ['_randomNumberGenerator', '_unitRegistry'];
  private _randomNumberGenerator: () => number;
  private _unitRegistry: UnitRegistry;

  constructor(
    from: Tile,
    to: Tile,
    unit: Unit,
    ruleRegistry: RuleRegistry = ruleRegistryInstance,
    unitRegistry: UnitRegistry = unitRegistryInstance,
    randomNumberGenerator: () => number = rngInstance
  ) {
    super(from, to, unit, ruleRegistry);

    this._unitRegistry = unitRegistry;
    this._randomNumberGenerator = randomNumberGenerator;
  }

  perform(): void {
    // Each unit on the tile at the strength it would defend at against this attacker, strongest first: that's the one
    //  that defends. With `DefenderRank` rules, the best score defends instead.
    const candidates = this._unitRegistry
        .getByTile(this.to())
        .map((unit: Unit): [Unit, ReturnType<typeof strength>] => [
          unit,
          strength(this.unit(), unit, this.ruleRegistry()),
        ]),
      [[defender, [attack, defence]]] =
        this.ruleRegistry().get(DefenderRank).length === 0
          ? candidates.sort(
              ([, [, a]], [, [, b]]): number => b.value() - a.value()
            )
          : this.rankDefenders(candidates),
      power = Math.min(1, this.unit().moves().value());

    if (
      this.ruleRegistry()
        .process(Unopposed, this.unit(), defender, this)
        .some((answer: boolean | void): boolean => answer === true)
    ) {
      return;
    }

    // The handicaps that are part of the fight, not of choosing who fights it.
    this.ruleRegistry().process(
      BattleStrength,
      this.unit(),
      defender,
      attack,
      defence
    );

    // The strengths the single roll fights at, for `BattleFought`.
    const used: [number, number] = [attack.value() * power, defence.value()],
      result = this.ruleRegistry()
        .process(
          CombatResolver,
          this.unit(),
          defender,
          attack,
          defence,
          power,
          this._randomNumberGenerator
        )
        .find(
          (answer: CombatResult | undefined): boolean => answer !== undefined
        );

    if (result !== undefined) {
      this.resolve(result, defender, power, used);

      return;
    }

    if (this.winsRolls(defender, attack, defence, power)) {
      this.ruleRegistry().process(
        BattleFought,
        this.unit(),
        defender,
        this,
        ...used
      );
      this.ruleRegistry().process(Defeated, defender, this.unit(), this);

      this.unit().moves().subtract(power, this.constructor.name);

      this.ruleRegistry().process(Moved, this.unit(), this);

      return;
    }

    this.ruleRegistry().process(
      BattleFought,
      defender,
      this.unit(),
      this,
      ...used
    );
    this.ruleRegistry().process(Defeated, this.unit(), defender, this);

    this.ruleRegistry().process(Moved, this.unit(), this);
  }

  /**
   * Whether the attacker wins the single roll, `attack × power × random ≥ defence × random` with the attacker's draw
   *  first, as many times in a row as the `AttackRolls` rules ask (the largest answer, once with none). The first roll
   *  it loses ends the battle. An attack of 0 never wins, as v474.05's `rand_scaled(0) > rand_scaled(def)` never does,
   *  but its roll is still drawn.
   */
  private winsRolls(
    defender: Unit,
    attack: ReturnType<typeof strength>[0],
    defence: ReturnType<typeof strength>[1],
    power: number
  ): boolean {
    const rolls = this.ruleRegistry()
      .process(AttackRolls, this.unit(), defender, attack, defence)
      .reduce(
        (most: number, answer: number | undefined): number =>
          typeof answer === 'number' && Number.isFinite(answer)
            ? Math.max(most, Math.floor(answer))
            : most,
        1
      );

    for (let roll = 0; roll < rolls; roll++) {
      const won =
        attack.value() * power * this._randomNumberGenerator() >=
        defence.value() * this._randomNumberGenerator();

      if (!won || attack.value() <= 0) {
        return false;
      }
    }

    return true;
  }

  /**
   * The candidates in the order the `DefenderRank` rules score them, highest first; equal scores keep the square's
   *  order. A unit's score is the first answer that isn't `undefined`, its defence if there is none, and `-Infinity`
   *  for `NaN`.
   */
  private rankDefenders(
    candidates: [Unit, ReturnType<typeof strength>][]
  ): [Unit, ReturnType<typeof strength>][] {
    return candidates
      .map(
        ([unit, [attack, defence]]: [Unit, ReturnType<typeof strength>]): [
          [Unit, ReturnType<typeof strength>],
          number
        ] => {
          const answer = this.ruleRegistry()
              .process(DefenderRank, this.unit(), unit, attack, defence)
              .find(
                (score: number | undefined): boolean => score !== undefined
              ),
            score = answer === undefined ? defence.value() : answer;

          return [
            [unit, [attack, defence]],
            Number.isNaN(score) ? -Infinity : score,
          ];
        }
      )
      .sort(([, a], [, b]): number => (a === b ? 0 : b > a ? 1 : -1))
      .map(
        ([candidate]: [[Unit, ReturnType<typeof strength>], number]): [
          Unit,
          ReturnType<typeof strength>
        ] => candidate
      );
  }

  /**
   * Applies a `CombatResolver`'s result: the winner keeps the damage it took, `BattleFought` is processed (at the
   *  result's own `attack` and `defence` where it gives them as numbers, otherwise at `used`, the strengths the
   *  resolver was given), the loser is `Defeated`, an attacker that won spends `power` of its moves as after the single
   *  roll, and then `Damaged` is processed for a winner that took damage, before `Moved`. With a `retreat`, the loser
   *  keeps its damage too and gets away instead (`retreat`). A result that doesn't name this battle's attacker and
   *  defender as winner and loser, that leaves the winner, or one that gets away, with no hit points, or that has one get
   *  away to a tile it can't, is a bug in the ruleset: it throws `CombatResultError` and changes nothing.
   */
  private resolve(
    result: RetreatResult & { attack?: unknown; defence?: unknown },
    defender: Unit,
    power: number,
    used: [number, number]
  ): void {
    const attacker = this.unit(),
      { winner, loser } = result,
      fought: [number, number] = [
        typeof result.attack === 'number' ? result.attack : used[0],
        typeof result.defence === 'number' ? result.defence : used[1],
      ];

    if (
      !(
        (winner === attacker && loser === defender) ||
        (winner === defender && loser === attacker)
      )
    ) {
      throw new CombatResultError(
        'A CombatResolver result must name the attacker and the defender as the winner and the loser, one each.'
      );
    }

    const damageTo = (unit: Unit): number =>
        unit === attacker ? result.attackerDamage : result.defenderDamage,
      retreat = result.retreat ?? null,
      survivors = retreat === null ? [winner] : [winner, loser];

    if (
      retreat !== null &&
      (loser === attacker
        ? retreat !== attacker.tile()
        : retreat === attacker.tile() || retreat === defender.tile())
    ) {
      throw new CombatResultError(
        "A CombatResolver result must have an attacker retreat to its own tile, and a defender to neither its own nor the attacker's."
      );
    }

    survivors.forEach((unit: Unit): void => {
      const damage = damageTo(unit),
        [, maximum] = unit.hitPoints();

      if (damage > 0 && unit.damage() + damage >= maximum) {
        throw new CombatResultError(
          `A CombatResolver result must leave ${
            unit === winner ? 'the winner' : 'a unit that retreats'
          } alive: ${unit.damage() + damage} damage of ${maximum} hit points.`
        );
      }
    });

    survivors
      .filter((unit: Unit): boolean => damageTo(unit) > 0)
      .forEach((unit: Unit): void =>
        unit.setDamage(unit.damage() + damageTo(unit))
      );

    const damaged = damageTo(winner) > 0;

    if (retreat !== null) {
      this.retreat(
        loser,
        winner,
        retreat,
        power,
        survivors.filter((unit: Unit): boolean => damageTo(unit) > 0)
      );

      return;
    }

    this.ruleRegistry().process(BattleFought, winner, loser, this, ...fought);
    this.ruleRegistry().process(Defeated, loser, winner, this);

    if (winner === attacker) {
      attacker.moves().subtract(power, this.constructor.name);
    }

    if (damaged) {
      this.ruleRegistry().process(Damaged, winner, loser, this);
    }

    this.ruleRegistry().process(Moved, attacker, this);
  }

  /** Nobody won: `unit` is on `to` with what's left of it. */
  private retreat(
    unit: Unit,
    from: Unit,
    to: Tile,
    power: number,
    damaged: Unit[]
  ): void {
    const attacker = this.unit();

    if (unit.tile() !== to) {
      unit.setTile(to);
    }

    attacker.moves().subtract(power, this.constructor.name);

    this.ruleRegistry().process(Retreated, unit, from, to, this);

    damaged.forEach((one: Unit): void => {
      this.ruleRegistry().process(
        Damaged,
        one,
        one === unit ? from : unit,
        this
      );
    });

    this.ruleRegistry().process(Moved, attacker, this);
  }
}

export default Attack;
