"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BattleStrength = void 0;
const Rule_1 = require("@civ-clone/core-rule/Rule");
/**
 * Changes the strengths `attacker` and `defender` fight at in the battle itself, after `Attack` has chosen the
 *  defender: a handicap that is part of the fight but not of what either side would expect from it. core-unit's
 *  `Strength` rules are what `strength()` gives, which also chooses the defender and is what a computer player's
 *  estimate of a battle sees; these aren't.
 *
 * Civ1's difficulty levels are such a handicap: v474.05's `battle()` (civd `BATTLE.C`) returns its estimate for the
 *  computer players before it halves their attacks on the human on the easiest levels.
 *
 * With a `CombatResolver`, the strengths these rules give are the ones the resolver gets.
 */
class BattleStrength extends Rule_1.default {
}
exports.BattleStrength = BattleStrength;
exports.default = BattleStrength;
//# sourceMappingURL=BattleStrength.js.map