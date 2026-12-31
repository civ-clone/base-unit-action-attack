# base-unit-action-attack

This package provides the `Attack` `Action` for `Unit`s.

An attack is fought by the unit on the attacked square that defends best against the attacker: the highest defence
after core-unit's `Strength` rules, the first of equals. It is a single roll, `attack × power × random ≥ defence ×
random` with the attacker's draw first, where `power` is the attacker's moves left up to 1. The loser is `Defeated`
(and destroyed by the game's rules); a winning attacker spends `power` of its moves.

Two optional core-unit rules change that, and a game that registers neither fights exactly as above:

- `DefenderRank` scores each unit on the square; the highest score defends (the first of equals), and a unit no rule
  answers for scores its defence.
- `CombatResolver` decides the battle. The winner keeps the damage the result gives it (`unit.setDamage`), the loser is
  `Defeated`, a winning attacker spends `power`, and then `Damaged` is processed for a winner that took damage, before
  `Moved`. A result must name the attacker and the defender as winner and loser and leave the winner alive (damage
  below its `HitPoints`); otherwise `perform` throws `CombatResultError` and changes nothing.

This package adds rules of its own, which `Attack` processes once the defender is chosen:

- `BattleStrength` changes the strengths of the battle itself, as `Strength` does, but only for the fight: not for
  choosing the defender or for what `strength()` gives a computer player's estimate. A `CombatResolver` gets the
  strengths it leaves. (Civ1's difficulty levels halve the computer players' attacks on the human this way.)
- `AttackRolls` asks for more than one roll: the attacker must win each, and the first it loses ends the battle as a
  defeat. The largest answer is used, and it applies only to the single roll, not to a `CombatResolver`. (Civ1's
  barbarians must win twice against a city.)

Once the battle is decided, and before the loser is `Defeated`, `Attack` processes `BattleFought` (`winner, loser,
action, attack, defence`), whichever of them won and whether the single roll or a `CombatResolver` decided it. `attack`
and `defence` are the strengths it was fought at: for the single roll, the attack times the share of a full attack the
attacker had the moves for, and the defence, both after the `BattleStrength` rules; for a resolver's battle, the
`attack` and `defence` its result gives, where it gives them as numbers, otherwise the strengths it was given. Both
units are still on the map then, so a rule can read anything else of the battle too, which a `Defeated` rule of another
package can't count on: a game's own `Defeated` rules may already have destroyed the loser or promoted the winner. A
winner that took damage in a resolver's battle has it already; a winning attacker hasn't spent its moves. `BattleFought`
is given from `Attack` too, so a package can find it through a module every release has.

A resolver's result can also name a tile to `retreat` to. Then the loser isn't `Defeated`: both units keep the damage the
result gives them (which has to leave both alive), the loser is put on that tile, the attacker spends `power`, and
`Retreated` is processed (`unit, from, to, action`), then `Damaged` for each that took damage, and `Moved`. An attacker's
`retreat` is the tile it attacked from, and a defender's is neither that nor its own; any other throws, as does a result
that leaves either dead. Nobody won, so there is no `BattleFought`. `RetreatResult` is the result's type. The unit is moved
by `setTile` alone, so ending its job, its being fortified, what it carries and what it sees are for the game's
`Retreated` rules. (Civ3's fast units get away from slow
ones this way.)

An `Unopposed` rule (`unit, defender, action`) is asked once the defender is chosen, before `BattleStrength`. Any
that answers `true` ends the attack there: there was nobody to fight, and the rule has done all that comes of it. `false`
is no veto, and every matching rule runs, so only one should match. (Civ3's Workers, Settlers and artillery are captured by
whoever walks onto them this way.)

An attack of 0 never wins the single roll, though its numbers are still drawn.

But for `Unopposed`, each rule's first answer that isn't `undefined` is used (a `NaN` score ranks last). A rule declines through its
criteria; every matching rule still runs, so only one resolver should match a battle.
