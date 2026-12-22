import { Battle } from '../sim/battle';
import { Dex, toID } from '../sim/dex';
import * as X from './boundless';
Object.assign((Dex as any).data.Abilities, X.Abilities);
for (const id in X.Abilities) (Dex as any).loadAliases().delete(id); /* a few of these names are nicknames for something else over there */
/* the game shortens some names to fit, and uses older spellings */
const OLD: any = { fletchindr: 'fletchinder', barrskewda: 'barraskewda', corvsquire: 'corvisquire', corvknight: 'corviknight', kilwattrel: 'kilowattrel', centskorch: 'centiskorch', poltegeist: 'polteageist', crabmnable: 'crabominable', squawkbily: 'squawkabilly', basculgion: 'basculegion', meowscrada: 'meowscarada', fezandipti: 'fezandipiti', dudnsparce: 'dudunsparce', blacphalon: 'blacephalon', bramblghst: 'brambleghast', poltchgist: 'poltchageist', brutebonnt: 'brutebonnet', fluttrmane: 'fluttermane', slithrwing: 'slitherwing', roarngmoon: 'roaringmoon', walkngwake: 'walkingwake', gougngfire: 'gougingfire', stonjorner: 'stonjourner', ironjuglis: 'ironjugulis', ironvalint: 'ironvaliant', ironbouldr: 'ironboulder', sandshocks: 'sandyshocks', hijumpkick: 'highjumpkick', faintattack: 'feintattack', smellingsalt: 'smellingsalts', electerrain: 'electricterrain', compoundeyes: 'compoundeyes', lightningrod: 'lightningrod' };
const D: any = Dex;
const key = (s: string) => { const i = toID(String(s).normalize('NFD').replace(/♀/g, 'f').replace(/♂/g, 'm')); return OLD[i] || i; };
const get = (kind: string, s: string) => { const r = D[kind].get(key(s)); return r.exists ? r : null; };
export const lookup = {
	species(name: string, num: number, form: number) { const s = num === 29 ? D.species.get('nidoranf') : num === 32 ? D.species.get('nidoranm') : get('species', name); if (!s) return null; const f = form && s.formeOrder && s.formeOrder[form] ? D.species.get(s.formeOrder[form]) : null; return f && f.exists && !f.isMega && !f.battleOnly ? f : s; },
	move: (n: string) => get('moves', n), ability: (n: string) => get('abilities', n === 'As One' ? 'As One (Glastrier)' : n), item: (n: string) => get('items', n),
};
/* Pokémon use the stats they have in the player's own game. When one changes form, they change in proportion. */
class Duel extends (Battle as any) {
	spreadModify(base: any, set: any) {
		const calc = super.spreadModify(base, set); if (!set.real) return calc;
		if (!set.from) set.from = super.spreadModify(D.species.get(set.species).baseStats, set);
		const o: any = {}; for (const s in calc) o[s] = Math.max(1, Math.floor(set.real[s] * calc[s] / set.from[s])); return o;
	}
}
export function make({ a, b, seed }: any) {
	const team = (t: any[]) => t.map(m => ({ name: m.name, species: m.species, item: m.item || '', ability: m.ability, moves: m.moves, nature: m.nature, gender: m.gender, level: m.level, shiny: m.shiny, evs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 }, ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 }, happiness: m.happiness, real: m.real, pid: m.pid }));
	const B: any = new (Duel as any)({ formatid: 'gen9boundless', format: D.formats.get('gen9boundless'), seed: 'gen5,' + String(seed).slice(0, 16), strictChoices: false });
	B.setPlayer('p1', { name: a.name, team: team(a.team) }); B.setPlayer('p2', { name: b.name, team: team(b.team) });
	const side = (s: string) => B.sides[s === 'a' ? 0 : 1];
	const play = (s: any, c: string) => { if (!s.activeRequest || s.activeRequest.wait || s.isChoiceDone()) return; if (!/^(move [1-4]( mega)?|switch [1-6])$/.test(c) || !s.choose(c)) { s.clearChoice(); s.autoChoose(); } };
	return {
		B, get ended() { return B.ended; }, get winner() { return !B.ended ? null : B.winner === B.sides[0].name && B.winner !== B.sides[1].name ? 'a' : B.winner === B.sides[1].name ? 'b' : 'draw'; },
		req: (s: string) => side(s).activeRequest, log: () => B.log as string[],
		team: (s: string) => side(s).pokemon, active: (s: string) => side(s).active[0],
		/* would this choice be allowed? */
		ok(s: string, c: string) { const x = side(s), r = x.choose(c); x.clearChoice(); return !!r; },
		step(ca: string, cb: string) { if (B.ended) return; play(B.sides[0], ca); play(B.sides[1], cb); if (B.allChoicesDone()) B.commitChoices(); },
	};
}
export const version = 1;
