"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BattleFought = void 0;
const Rule_1 = require("@civ-clone/core-rule/Rule");
/**
 * `winner` won a battle against `loser`, fought by `action`: `action.unit()` attacked. `Attack` processes it once the
 *  battle is decided and before the loser is `Defeated`, so both units are still on the map, with their improvements,
 *  and their strengths can still be read as the battle was fought. A winner that took damage in a `CombatResolver`'s
 *  battle already has it; a winning attacker hasn't spent its moves yet.
 *
 * Listen here, rather than with a `Defeated` rule, for what depends on the battle itself (its odds, say): a game's own
 *  `Defeated` rules may destroy the loser, or promote the winner, before another package's run.
 */
class BattleFought extends Rule_1.default {
}
exports.BattleFought = BattleFought;
exports.default = BattleFought;
//# sourceMappingURL=BattleFought.js.map