import Action from '@civ-clone/core-unit/Action';
import Rule from '@civ-clone/core-rule/Rule';
import Tile from '@civ-clone/core-world/Tile';
import Unit from '@civ-clone/core-unit/Unit';
/**
 * `unit` got away from a battle against `from` that `action` began, instead of losing it, because the
 *  `CombatResolver`'s result gave it a tile to `retreat` to. An attacker's is the tile it attacked from. The unit is
 *  there already, by `Unit.setTile` alone: it hasn't `Moved`, so what a game does as a unit reaches a tile (showing it
 *  what is around it, say) is this rule's to do. Both sides have the damage they took, and an attacker has spent its
 *  moves. Nobody won: there is no `BattleFought` and no `Defeated`.
 */
export declare class Retreated extends Rule<
  [unit: Unit, from: Unit, to: Tile, action: Action],
  void
> {}
export default Retreated;
