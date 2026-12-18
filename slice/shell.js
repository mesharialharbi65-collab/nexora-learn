// درس ومرح — GameShell adapter + the 9-slot registry from the audit.
// Every mini-game (inline micro-game or an existing game page) talks to the village through four hooks:
//   onStart(ctx) → onAnswer(q, ok, tries) → onHint(q) → onComplete(result)
// The village never needs to know how a game looks; it only asks for a supply and gets a result back.

export const REGISTRY = [
  // id            existing page            verdict    mechanic              subject    supply         modes
  { id: 'patchwork', legacy: '/play/workshop/', verdict: 'keep',    verb: 'shade & place',      subject: 'math',    supply: 'seeds',  modes: ['forward', 'inverse'], inline: 'plant' },
  { id: 'mine',      legacy: '/play/treasure/', verdict: 'replace', verb: 'break rock groups',  subject: 'math',    supply: 'stone',  modes: ['forward', 'inverse'] },
  { id: 'scale',     legacy: '/play/tower/',    verdict: 'replace', verb: 'balance weights',    subject: 'math',    supply: 'coins',  modes: ['inverse'] },
  { id: 'canal',     legacy: '/play/runner/',   verdict: 'keep',    verb: 'steer channel',      subject: 'math',    supply: 'water',  modes: ['forward'] },
  { id: 'saw',       legacy: '/play/quiz/',     verdict: 'replace', verb: 'saw the wrong step', subject: 'both',    supply: 'wood',   modes: ['error_spot', 'exam_mirror'] },
  { id: 'bundle',    legacy: '/play/spell/',    verdict: 'keep',    verb: 'swipe letter tiles', subject: 'english', supply: 'wheat',  modes: ['forward'] },
  { id: 'pack',      legacy: '/play/puzzle/',   verdict: 'keep',    verb: 'fill crate label',   subject: 'english', supply: 'crates', modes: ['forward', 'inverse'], inline: 'deliver' },
  { id: 'echo',      legacy: '/play/detective/',verdict: 'merge',   verb: 'hear & match',       subject: 'english', supply: 'roost',  modes: ['forward', 'inverse'] },
  { id: 'repair',    legacy: '/play/memory/',   verdict: 'keep',    verb: 'match parts',        subject: 'both',    supply: 'rush',   modes: ['forward', 'inverse'] }
];
export const SKINS = { pickOne: ['/play/balloons/', '/play/camel/', '/play/falcon/'] };   // merged: visual skins of one tap-1-of-4 mechanic

export class GameShell {
  // game = {id, onStart(ctx, api), onAnswer?, onHint?, onComplete?}
  constructor(game, hooks = {}) { this.game = game; this.hooks = hooks; this.result = { id: game.id, answers: [], hints: 0 }; }
  start(ctx) {
    return new Promise(resolve => {
      const api = {
        answer: (q, ok, tries) => { this.result.answers.push({ mode: q.mode, ok, tries }); this.game.onAnswer && this.game.onAnswer(q, ok, tries); this.hooks.onAnswer && this.hooks.onAnswer(q, ok, tries); },
        hint: q => { this.result.hints++; this.game.onHint && this.game.onHint(q); this.hooks.onHint && this.hooks.onHint(q); },
        complete: extra => { Object.assign(this.result, extra || {}); this.game.onComplete && this.game.onComplete(this.result); this.hooks.onComplete && this.hooks.onComplete(this.result); resolve(this.result); }
      };
      this.game.onStart(ctx, api);
    });
  }
}

// An existing game page joins through the same contract: we open it with a return address,
// and the page calls back with ?dm_return=<slot>&ok=<n>&total=<n> (wiring per page is phase 2).
export function launchLegacy(slot, grade) {
  const back = encodeURIComponent(location.pathname + '#from-' + slot.id);
  location.href = `${slot.legacy}?grade=${grade}&dm_return=${back}`;
}
