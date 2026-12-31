"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Unopposed = void 0;
const Rule_1 = require("@civ-clone/core-rule/Rule");
/**
 * Asked as `action` begins, before anything of the battle: whether there is none to fight. `defender` is who would
 *  defend, the best of those there. A rule that answers `true` has done all that comes of it (taken who is there, moved
 *  `unit`, spent its moves), and `Attack` does nothing more. One `true` is enough: `false` is
 *  no veto, and every matching rule runs, so only one should match. With no `true` the battle is fought.
 */
class Unopposed extends Rule_1.default {
}
exports.Unopposed = Unopposed;
exports.default = Unopposed;
//# sourceMappingURL=Unopposed.js.map