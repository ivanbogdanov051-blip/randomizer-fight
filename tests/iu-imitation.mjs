// LOCAL IMITATION of IU Arena rooms and storage, for tests only. It is not the IU service:
// it follows the public guide (room/message/offline/roomError events, 8 seats, message size limits).
export class Hub {
  constructor() { this.rooms = []; this.clients = new Map(); this.store = new Map(); this.stats = { maxAll: 0, maxOne: 0, tooBig: 0, sent: new Map() }; this.nextRoom = 1; }
  data(account) { if (!this.store.has(account)) this.store.set(account, {}); return this.store.get(account); }
  add(id, emit) { this.clients.set(id, { id, emit, room: null, off: false }); }
  tell(room) { for (const id of room.players) { const c = this.clients.get(id); if (!c.off) c.emit('room', { self: id, players: room.players.map(p => ({ id: p })), host: room.players[0], mode: room.mode, limit: room.limit }); } }
  call(id, name, a) {
    const c = this.clients.get(id); if (!c) return;
    if (name === 'join') {
      if (this.refuse) { c.emit('roomError', { code: 4013 }); return; }
      this.leave(c);
      let r = this.rooms.find(q => q.mode === a.mode && q.limit === a.limit && q.players.length < q.limit);
      if (!r) { r = { n: this.nextRoom++, mode: a.mode, limit: a.limit, players: [] }; this.rooms.push(r); }
      r.players.push(id); c.room = r; this.tell(r);
    } else if (name === 'leave') this.leave(c);
    else if (name === 'send' || name === 'sendTo') {
      const all = name === 'send', data = all ? a : a.data, size = JSON.stringify({ from: id, data }).length;
      this.stats[all ? 'maxAll' : 'maxOne'] = Math.max(this.stats[all ? 'maxAll' : 'maxOne'], size);
      this.stats.sent.set(id, (this.stats.sent.get(id) || 0) + 1);
      if (size > (all ? 8192 : 65536)) { this.stats.tooBig++; return; }
      if (!c.room || c.off) return;
      for (const to of all ? c.room.players : c.room.players.filter(p => p === a.id)) {
        const o = this.clients.get(to); if (to === id || o.off) continue;
        o.emit('message', { from: id, data }); if (this.twice) o.emit('message', { from: id, data });
      }
    } else if (name === 'set') this.data(c.account)[a.key] = a.value;
  }
  leave(c) { const r = c.room; if (!r) return; c.room = null; r.players = r.players.filter(p => p !== c.id); if (r.players.length) this.tell(r); else this.rooms = this.rooms.filter(q => q !== r); }
  // the connection drops: after a while IU gives the seat up and names another host
  drop(id, seatLost) { const c = this.clients.get(id); c.off = true; c.emit('offline', {}); if (seatLost) { const r = c.room; c.room = null; r.players = r.players.filter(p => p !== id); c.old = r; this.tell(r); } }
  back(id) { const c = this.clients.get(id); c.off = false; if (c.old) { c.room = c.old; c.old = null; c.room.players.push(id); this.tell(c.room); } else this.tell(c.room); }
}
// page side, placed before the game's scripts
export const shim = (id, data) => `<script>(() => {
  const on = {}, call = (n, a) => window.__iuCall(${JSON.stringify(id)}, n, JSON.parse(JSON.stringify(a === undefined ? null : a))), mem = ${JSON.stringify(data).replace(/</g, '\\u003c')};
  window.__iuEmit = (e, d) => { for (const f of on[e] || []) f(d); };
  globalThis.IUArena = { gameId: 'test', playerId: ${JSON.stringify(id)},
    storage: { getItem: k => k in mem ? mem[k] : null, setItem: (k, v) => { mem[k] = v; return call('set', { key: k, value: v }); } },
    on: (e, f) => { (on[e] = on[e] || []).push(f); }, join: o => { call('join', o); }, leave: () => { call('leave'); },
    send: d => { call('send', d); }, sendTo: (id, data) => { call('sendTo', { id, data }); }, roomCode: () => 'ABCDEF012345' };
})()</script>`;
