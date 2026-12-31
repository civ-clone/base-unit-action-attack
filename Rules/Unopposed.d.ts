import Action from '@civ-clone/core-unit/Action';
import Rule from '@civ-clone/core-rule/Rule';
import Unit from '@civ-clone/core-unit/Unit';
/**
 * Asked as `action` begins, before anything of the battle: whether there is none to fight. `defender` is who would
 *  defend, the best of those there. A rule that answers `true` has done all that comes of it (taken who is there, moved
 *  `unit`, spent its moves), and `Attack` does nothing more. Any other answer leaves the battle to be fought, as does
 *  having no such rule.
 */
export declare class Unopposed extends Rule<
  [unit: Unit, defender: Unit, action: Action],
  boolean | void
> {}
export default Unopposed;
