"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Attack = exports.CombatResultError = exports.BattleFought = void 0;
const RuleRegistry_1 = require("@civ-clone/core-rule/RuleRegistry");
const UnitRegistry_1 = require("@civ-clone/core-unit/UnitRegistry");
const Action_1 = require("@civ-clone/core-unit/Action");
const AttackRolls_1 = require("./Rules/AttackRolls");
const BattleFought_1 = require("./Rules/BattleFought");
exports.BattleFought = BattleFought_1.default;
const BattleStrength_1 = require("./Rules/BattleStrength");
const CombatResolver_1 = require("@civ-clone/core-unit/Rules/CombatResolver");
const Damaged_1 = require("@civ-clone/core-unit/Rules/Damaged");
const Defeated_1 = require("@civ-clone/core-unit/Rules/Defeated");
const DefenderRank_1 = require("@civ-clone/core-unit/Rules/DefenderRank");
const Moved_1 = require("@civ-clone/core-unit/Rules/Moved");
const core_random_1 = require("@civ-clone/core-random");
const strength_1 = require("@civ-clone/core-unit/strength");
/**
 * A `CombatResolver` gave a result `Attack` can't apply: a bug in the ruleset, not something a player did.
 */
class CombatResultError extends Error {
}
exports.CombatResultError = CombatResultError;
class Attack extends Action_1.default {
    constructor(from, to, unit, ruleRegistry = RuleRegistry_1.instance, unitRegistry = UnitRegistry_1.instance, randomNumberGenerator = core_random_1.instance) {
        super(from, to, unit, ruleRegistry);
        this._unitRegistry = unitRegistry;
        this._randomNumberGenerator = randomNumberGenerator;
    }
    perform() {
        // Each unit on the tile at the strength it would defend at against this attacker, strongest first: that's the one
        //  that defends. With `DefenderRank` rules, the best score defends instead.
        const candidates = this._unitRegistry
            .getByTile(this.to())
            .map((unit) => [
            unit,
            (0, strength_1.default)(this.unit(), unit, this.ruleRegistry()),
        ]), [[defender, [attack, defence]]] = this.ruleRegistry().get(DefenderRank_1.default).length === 0
            ? candidates.sort(([, [, a]], [, [, b]]) => b.value() - a.value())
            : this.rankDefenders(candidates), power = Math.min(1, this.unit().moves().value());
        // The handicaps that are part of the fight, not of choosing who fights it.
        this.ruleRegistry().process(BattleStrength_1.default, this.unit(), defender, attack, defence);
        // The strengths the single roll fights at, for `BattleFought`.
        const used = [attack.value() * power, defence.value()], result = this.ruleRegistry()
            .process(CombatResolver_1.default, this.unit(), defender, attack, defence, power, this._randomNumberGenerator)
            .find((answer) => answer !== undefined);
        if (result !== undefined) {
            this.resolve(result, defender, power, used);
            return;
        }
        if (this.winsRolls(defender, attack, defence, power)) {
            this.ruleRegistry().process(BattleFought_1.default, this.unit(), defender, this, ...used);
            this.ruleRegistry().process(Defeated_1.default, defender, this.unit(), this);
            this.unit().moves().subtract(power, this.constructor.name);
            this.ruleRegistry().process(Moved_1.default, this.unit(), this);
            return;
        }
        this.ruleRegistry().process(BattleFought_1.default, defender, this.unit(), this, ...used);
        this.ruleRegistry().process(Defeated_1.default, this.unit(), defender, this);
        this.ruleRegistry().process(Moved_1.default, this.unit(), this);
    }
    /**
     * Whether the attacker wins the single roll, `attack × power × random ≥ defence × random` with the attacker's draw
     *  first, as many times in a row as the `AttackRolls` rules ask (the largest answer, once with none). The first roll
     *  it loses ends the battle. An attack of 0 never wins, as v474.05's `rand_scaled(0) > rand_scaled(def)` never does,
     *  but its roll is still drawn.
     */
    winsRolls(defender, attack, defence, power) {
        const rolls = this.ruleRegistry()
            .process(AttackRolls_1.default, this.unit(), defender, attack, defence)
            .reduce((most, answer) => typeof answer === 'number' && Number.isFinite(answer)
            ? Math.max(most, Math.floor(answer))
            : most, 1);
        for (let roll = 0; roll < rolls; roll++) {
            const won = attack.value() * power * this._randomNumberGenerator() >=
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
    rankDefenders(candidates) {
        return candidates
            .map(([unit, [attack, defence]]) => {
            const answer = this.ruleRegistry()
                .process(DefenderRank_1.default, this.unit(), unit, attack, defence)
                .find((score) => score !== undefined), score = answer === undefined ? defence.value() : answer;
            return [
                [unit, [attack, defence]],
                Number.isNaN(score) ? -Infinity : score,
            ];
        })
            .sort(([, a], [, b]) => (a === b ? 0 : b > a ? 1 : -1))
            .map(([candidate]) => candidate);
    }
    /**
     * Applies a `CombatResolver`'s result: the winner keeps the damage it took, `BattleFought` is processed (at the
     *  result's own `attack` and `defence` where it gives them as numbers, otherwise at `used`, the strengths the
     *  resolver was given), the loser is `Defeated`, an attacker that won spends `power` of its moves as after the single
     *  roll, and then `Damaged` is processed for a winner that took damage, before `Moved`. A result that doesn't name
     *  this battle's attacker and defender as winner and loser, or that leaves the winner with no hit points, is a bug in
     *  the ruleset: it throws `CombatResultError` and changes nothing.
     */
    resolve(result, defender, power, used) {
        const attacker = this.unit(), { winner, loser } = result, fought = [
            typeof result.attack === 'number' ? result.attack : used[0],
            typeof result.defence === 'number' ? result.defence : used[1],
        ];
        if (!((winner === attacker && loser === defender) ||
            (winner === defender && loser === attacker))) {
            throw new CombatResultError('A CombatResolver result must name the attacker and the defender as the winner and the loser, one each.');
        }
        const damage = winner === attacker ? result.attackerDamage : result.defenderDamage, damaged = damage > 0, [, maximum] = winner.hitPoints();
        if (damaged && winner.damage() + damage >= maximum) {
            throw new CombatResultError(`A CombatResolver result must leave the winner alive: ${winner.damage() + damage} damage of ${maximum} hit points.`);
        }
        if (damaged) {
            winner.setDamage(winner.damage() + damage);
        }
        this.ruleRegistry().process(BattleFought_1.default, winner, loser, this, ...fought);
        this.ruleRegistry().process(Defeated_1.default, loser, winner, this);
        if (winner === attacker) {
            attacker.moves().subtract(power, this.constructor.name);
        }
        if (damaged) {
            this.ruleRegistry().process(Damaged_1.default, winner, loser, this);
        }
        this.ruleRegistry().process(Moved_1.default, attacker, this);
    }
}
exports.Attack = Attack;
Attack.transient = ['_randomNumberGenerator', '_unitRegistry'];
exports.default = Attack;
//# sourceMappingURL=Attack.js.map