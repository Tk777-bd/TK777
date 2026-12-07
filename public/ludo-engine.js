/* TK777 Ludo rules engine — classic 2–4 player rules.
 * Pure deterministic rules; the server remains authoritative for dice, turns and payouts.
 */
(function (root) {
  'use strict';
  const COLORS = ['red', 'green', 'yellow', 'blue'];
  const START = { red: 0, green: 13, yellow: 26, blue: 39 };
  const SAFE = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
  const TRACK = [
    [6,1],[6,2],[6,3],[6,4],[6,5],[5,6],[4,6],[3,6],[2,6],[1,6],[0,6],[0,7],[0,8],
    [1,8],[2,8],[3,8],[4,8],[5,8],[6,9],[6,10],[6,11],[6,12],[6,13],[6,14],[7,14],
    [8,14],[8,13],[8,12],[8,11],[8,10],[8,9],[9,8],[10,8],[11,8],[12,8],[13,8],[14,8],
    [14,7],[14,6],[13,6],[12,6],[11,6],[10,6],[9,6],[8,5],[8,4],[8,3],[8,2],[8,1],
    [8,0],[7,0],[6,0]
  ];
  const LANES = {
    red:[[7,1],[7,2],[7,3],[7,4],[7,5],[7,6]],
    green:[[1,7],[2,7],[3,7],[4,7],[5,7],[6,7]],
    yellow:[[7,13],[7,12],[7,11],[7,10],[7,9],[7,8]],
    blue:[[13,7],[12,7],[11,7],[10,7],[9,7],[8,7]]
  };
  const HOMES = {
    red:[[1,1],[4,1],[1,4],[4,4]], green:[[10,1],[13,1],[10,4],[13,4]],
    yellow:[[10,10],[13,10],[10,13],[13,13]], blue:[[1,10],[4,10],[1,13],[4,13]]
  };
  function createState(players) {
    if (!Array.isArray(players) || players.length < 2 || players.length > 4) throw Error('২–৪ জন খেলোয়াড় নির্বাচন করুন');
    const seen = new Set();
    const seats = players.map((p, i) => {
      const color = String(p.color || COLORS[i]).toLowerCase();
      if (!COLORS.includes(color) || seen.has(color)) throw Error('প্রত্যেক খেলোয়াড়ের আলাদা রং হতে হবে');
      seen.add(color);
      return { id: String(p.id), name: String(p.name || 'Player'), color, bot: !!p.bot, stake: p.bot ? 0 : Number(p.stake || 0) };
    });
    return { players: seats, tokens: Object.fromEntries(seats.map(p => [p.id, [-1,-1,-1,-1]])),
      turnIndex: 0, phase: 'roll', dice: null, legalTokens: [], sixStreak: 0, winnerId: null,
      lastMove: 'ম্যাচ শুরু হয়েছে' };
  }
  function legalTokens(state, playerId, dice) {
    const t = state.tokens[String(playerId)] || [];
    return t.map((pos, index) => ({pos,index})).filter(x => x.pos < 57 && (x.pos < 0 ? dice === 6 : x.pos + dice <= 57)).map(x => x.index);
  }
  function nextTurn(state) { state.turnIndex = (state.turnIndex + 1) % state.players.length; }
  function roll(state, playerId, dice) {
    if (state.phase !== 'roll' || state.players[state.turnIndex].id !== String(playerId)) throw Error('এখন আপনার চাল নয়');
    if (!Number.isInteger(dice) || dice < 1 || dice > 6) throw Error('ডাইস সঠিক নয়');
    const streak = dice === 6 ? state.sixStreak + 1 : 0;
    state.lastDice = dice;
    if (streak >= 3) {
      state.sixStreak = 0; state.lastMove = 'পরপর তিনবার ৬ — চাল পরের খেলোয়াড়ের'; nextTurn(state); return { skipped: true };
    }
    state.sixStreak = streak;
    const legal = legalTokens(state, playerId, dice);
    if (!legal.length) {
      state.lastMove = 'চাল দেওয়ার মতো গুটি নেই';
      if (dice !== 6) { state.sixStreak = 0; nextTurn(state); }
      return { skipped: true };
    }
    state.phase = 'move'; state.dice = dice; state.legalTokens = legal;
    return { legalTokens: legal };
  }
  function move(state, playerId, tokenIndex) {
    const player = state.players[state.turnIndex], id = String(playerId);
    if (!player || player.id !== id || state.phase !== 'move' || !state.legalTokens.includes(tokenIndex)) throw Error('এই গুটিটি এখন চাল দেওয়া যাবে না');
    const old = state.tokens[id][tokenIndex], next = old < 0 ? 0 : old + state.dice, dice = state.dice;
    state.tokens[id][tokenIndex] = next;
    let captured = false;
    if (next < 52) {
      const absolute = (START[player.color] + next) % 52;
      if (!SAFE.has(absolute)) {
        for (const other of state.players) {
          if (other.id === id) continue;
          state.tokens[other.id].forEach((pos, i) => {
            if (pos >= 0 && pos < 52 && (START[other.color] + pos) % 52 === absolute) {
              state.tokens[other.id][i] = -1; captured = true;
            }
          });
        }
      }
    }
    const won = state.tokens[id].every(pos => pos === 57);
    state.winnerId = won ? id : null;
    state.lastMove = won ? 'সব গুটি ঘরে পৌঁছেছে — জয়ী!' : captured ? 'প্রতিপক্ষের গুটি কাটা হয়েছে' : 'গুটি চাল দেওয়া হয়েছে';
    state.phase = 'roll'; state.dice = null; state.legalTokens = [];
    if (!won && dice !== 6 && !captured) { state.sixStreak = 0; nextTurn(state); }
    return { captured, won, extraTurn: !won && (dice === 6 || captured) };
  }
  function coordinates(state, playerId, tokenIndex) {
    const p = state.players.find(x => x.id === String(playerId));
    const pos = state.tokens[p.id][tokenIndex];
    if (pos < 0) return HOMES[p.color][tokenIndex];
    if (pos < 52) return TRACK[(START[p.color] + pos) % 52];
    return LANES[p.color][Math.min(5, pos - 52)];
  }
  function botChooseToken(state, playerId) {
    const legal = state.legalTokens;
    if (!legal.length) return null;
    const p = state.players.find(x => x.id === String(playerId));
    const dice = state.dice;
    let best = legal[0], bestScore = -Infinity;
    for (const i of legal) {
      const old = state.tokens[p.id][i], next = old < 0 ? 0 : old + dice;
      let score = next * 3 + (next === 57 ? 10000 : 0) + (old < 0 ? 30 : 0);
      if (next < 52) {
        const abs = (START[p.color] + next) % 52;
        if (!SAFE.has(abs) && state.players.some(o => o.id !== p.id && state.tokens[o.id].some(q => q >= 0 && q < 52 && (START[o.color] + q) % 52 === abs))) score += 500;
        if (SAFE.has(abs)) score += 15;
      }
      if (score > bestScore) { bestScore = score; best = i; }
    }
    return best;
  }
  const api = { COLORS, START, SAFE, TRACK, LANES, HOMES, createState, legalTokens, roll, move, coordinates, botChooseToken };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TK777LudoEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
