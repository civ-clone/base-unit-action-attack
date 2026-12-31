"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Retreated = void 0;
const Rule_1 = require("@civ-clone/core-rule/Rule");
/**
 * `unit` got away from a battle against `from` that `action` began, instead of losing it, because the
 *  `CombatResolver`'s result gave it a tile to `retreat` to. An attacker's is the tile it attacked from. The unit is
 *  there already, by `Unit.setTile` alone: it hasn't `Moved`, so what a game does as a unit reaches a tile (showing it
 *  what is around it, say) is this rule's to do. Both sides have the damage they took, and an attacker has spent its
 *  moves. Nobody won: there is no `BattleFought` and no `Defeated`.
 */
class Retreated extends Rule_1.default {
}
exports.Retreated = Retreated;
exports.default = Retreated;
//# sourceMappingURL=Retreated.js.map