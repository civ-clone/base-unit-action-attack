"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AttackRolls = void 0;
const Rule_1 = require("@civ-clone/core-rule/Rule");
/**
 * How many rolls in a row `attacker` must win to beat `defender`, given the strengths they fight at. The largest
 *  answer is used, and an attack with no answer is a single roll. Each roll draws the attacker's number first, and
 *  the first roll the attacker loses ends the battle as a defeat.
 *
 * Only the single roll asks: a battle a `CombatResolver` decides is the resolver's.
 *
 * Civ1's barbarians are such an attacker: v474.05's `battle()` (civd `BATTLE.C`) has a barbarian that wins against a
 *  city roll again, and the defender holds if it wins that one.
 */
class AttackRolls extends Rule_1.default {
}
exports.AttackRolls = AttackRolls;
exports.default = AttackRolls;
//# sourceMappingURL=AttackRolls.js.map