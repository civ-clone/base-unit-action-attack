import Attack, { Unopposed as Given } from '../Attack';
import { scripted, setUp } from './lib/setUp';
import BattleStrength from '../Rules/BattleStrength';
import CombatResolver from '@civ-clone/core-unit/Rules/CombatResolver';
import Defeated from '@civ-clone/core-unit/Rules/Defeated';
import Effect from '@civ-clone/core-rule/Effect';
import Moved from '@civ-clone/core-unit/Rules/Moved';
import Unit from '@civ-clone/core-unit/Unit';
import Unopposed from '../Rules/Unopposed';
import { expect } from 'chai';

describe('Attack: unopposed', (): void => {
  const attack = (...answers: (boolean | void)[]) => {
    const context = setUp(),
      { attackerPlayer, defenderPlayer, from, ruleRegistry, to } = context,
      attacker = context.unit(from, attackerPlayer, 2, 1, 1),
      weaker = context.unit(to, defenderPlayer, 0, 0),
      best = context.unit(to, defenderPlayer, 0, 1),
      heard: string[] = [],
      asked: unknown[] = [],
      rolls = scripted(1, 0),
      hear = (name: string) => new Effect((): any => void heard.push(name)),
      action = new Attack(
        from,
        to,
        attacker,
        ruleRegistry,
        context.unitRegistry,
        rolls.rng
      );

    ruleRegistry.register(
      ...answers.map(
        (answer) =>
          new Unopposed(
            new Effect((...args: [Unit, Unit, any]): boolean | void => {
              asked.push(...args);

              return answer;
            })
          )
      ),
      new BattleStrength(hear('strength')),
      new CombatResolver(hear('resolver')),
      new Defeated(hear('defeated')),
      new Moved(hear('moved'))
    );

    attacker.action(action);

    return { action, asked, attacker, best, heard, weaker };
  };

  it('should be over with nothing more done once a rule says so', (): void => {
    const { action, asked, attacker, best, heard } = attack(true);

    expect(asked.length).to.equal(3);
    expect(asked[0]).to.equal(attacker);
    expect(asked[1]).to.equal(best);
    expect(asked[2]).to.equal(action);
    expect(heard).to.eql([]);
    expect(attacker.moves().value()).to.equal(1);
  });

  it('should be over if any rule says so, though another does not', (): void => {
    const { attacker, heard } = attack(false, true);

    expect(heard).to.eql([]);
    expect(attacker.moves().value()).to.equal(1);
  });

  it('should be fought when none does', (): void => {
    [false, undefined].forEach((answer): void => {
      const { attacker, heard } = attack(answer);

      expect(heard).to.include.members(['strength', 'resolver', 'defeated']);
      expect(attacker.moves().value()).to.equal(0);
    });
  });

  it('should be given with the action too', (): void => {
    expect(Given).to.equal(Unopposed);
  });
});
