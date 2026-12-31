"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Retreated = void 0;
const Rule_1 = require("@civ-clone/core-rule/Rule");
/**
 * `unit` got away from a battle against `from` that `action` began, instead of losing it, because the
 *  `CombatResolver`'s result gave it a tile to `retreat` to. An attacker's is the tile it attacked from. The unit is
 *  there already, by `Unit.setTile` alone: it hasn't `Moved`, so what a game does as a unit leaves a tile and
 *  reaches another is this rule's to do: showing it what is around it, ending the job it was busy with and the pending
 *  effect of that job (which would otherwise finish on one tile or the other), taking away that it was fortified, and
 *  bringing what it carries, or taking it off the manifest of what carried it. Both sides have the damage they took, and an attacker has spent its
 *  moves. Nobody won: there is no `BattleFought` and no `Defeated`.
 */
class Retreated extends Rule_1.default {
}
exports.Retreated = Retreated;
exports.default = Retreated;
//# sourceMappingURL=Retreated.js.map