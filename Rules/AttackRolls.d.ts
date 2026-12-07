import { Attack, Defence } from '@civ-clone/core-unit/Yields';
import Rule from '@civ-clone/core-rule/Rule';
import Unit from '@civ-clone/core-unit/Unit';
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
export declare class AttackRolls extends Rule<
  [Unit, Unit, Attack, Defence],
  number
> {}
export default AttackRolls;
