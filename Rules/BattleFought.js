"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BattleFought = void 0;
const Rule_1 = require("@civ-clone/core-rule/Rule");
/**
 * `winner` won a battle against `loser`, fought by `action`: `action.unit()` attacked, at `attack` against `defence`,
 *  the strengths the battle was fought at. For the single roll, they are the attacker's attack times the share of a
 *  full attack it had the moves for, and the defender's defence, after the `BattleStrength` rules. For a
 *  `CombatResolver`'s battle, they are the strengths the resolver says it fought at (a result's own `attack` and
 *  `defence`, where it gives them), or else the same as the single roll's, the strengths it was given. `Attack`
 *  processes it once the battle is decided and before the loser is `Defeated`, so both units are still on the map, with
 *  their improvements, and their strengths can still be read as the battle was fought. A winner that took damage in a
 *  `CombatResolver`'s battle already has it; a winning attacker hasn't spent its moves yet.
 *
 * Listen here, rather than with a `Defeated` rule, for what depends on the battle itself (its odds, say): a game's own
 *  `Defeated` rules may destroy the loser, or promote the winner, before another package's run.
 */
class BattleFought extends Rule_1.default {
}
exports.BattleFought = BattleFought;
exports.default = BattleFought;
//# sourceMappingURL=BattleFought.js.map