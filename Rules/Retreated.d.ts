import Action from '@civ-clone/core-unit/Action';
import Rule from '@civ-clone/core-rule/Rule';
import Tile from '@civ-clone/core-world/Tile';
import Unit from '@civ-clone/core-unit/Unit';
/**
 * `unit` got away from a battle against `from` that `action` began, instead of losing it, because the
 *  `CombatResolver`'s result gave it a tile to `retreat` to. An attacker's is the tile it attacked from. The unit is
 *  there already, by `Unit.setTile` alone: it hasn't `Moved`, so what a game does as a unit leaves a tile and
 *  reaches another is this rule's to do: showing it what is around it, ending the job it was busy with and the pending
 *  effect of that job (which would otherwise finish on one tile or the other), taking away that it was fortified, and
 *  bringing what it carries, or taking it off the manifest of what carried it. Both sides have the damage they took, and an attacker has spent its
 *  moves. Nobody won: there is no `BattleFought` and no `Defeated`.
 */
export declare class Retreated extends Rule<
  [unit: Unit, from: Unit, to: Tile, action: Action],
  void
> {}
export default Retreated;
