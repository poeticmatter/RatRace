/*
 * Talks to the leaderboard server. The server hands out a ticket (a run id and its seed) before
 * each run, and gets back only the log of picks, never a score. See LEADERBOARD.md.
 */
globalThis.RatRaceLeaderboard = (() => {
  'use strict';

  const ENDPOINT = 'https://zavdrnttsfcupopdidda.supabase.co/functions/v1/ratrace-dev-leaderboard';
  const REQUEST_TIMEOUT_MS = 8_000;
  const TICKET_USABLE_MS = 5 * 60 * 60 * 1000; // the server accepts them for six hours
  const TICKETS_IN_HAND = 2; // one to play now, one so that Again never has to wait

  /** `code` is the server's reason, or 'offline' when it could not be reached. */
  class LeaderboardError extends Error {
    constructor(code) {
      super(code);
      this.code = code;
    }
  }

  function createPlayerId() {
    // Not crypto.randomUUID, which is missing when testing on a phone over plain http.
    const hex = Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');
    return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
  }

  async function send(message) {
    let response, reply;
    try {
      response = await fetch(ENDPOINT, {
        method: 'POST',
        body: JSON.stringify(message),
        keepalive: true,
        signal: AbortSignal.timeout?.(REQUEST_TIMEOUT_MS), // missing before iOS 16
      });
      reply = await response.json();
    } catch (error) {
      console.warn(`Leaderboard: "${message.action}" got no usable answer.`, error);
      throw new LeaderboardError('offline');
    }
    if (!response.ok) throw new LeaderboardError(reply.error ?? 'server-error');
    return reply;
  }

  function create({ fingerprint, store }) {
    let playerId = store.get('rr-player', null);
    if (!playerId) store.set('rr-player', playerId = createPlayerId());
    let initials = store.get('rr-initials', null);
    let tickets = [];

    async function fetchTickets() {
      const missing = TICKETS_IN_HAND - tickets.length;
      if (missing <= 0) return;
      try {
        const reply = await send({ action: 'tickets', fingerprint, count: missing });
        tickets.push(...reply.tickets.map(ticket => ({ ...ticket, receivedAt: Date.now() })));
      } catch (error) {
        // The game stays playable without tickets; those runs just aren't ranked.
        console.warn('Leaderboard: no tickets, so the next run may not be ranked.', error.code);
      }
    }

    /** A ticket for the next run, or null if there is none. Fetches a replacement. */
    function takeTicket() {
      tickets = tickets.filter(ticket => Date.now() - ticket.receivedAt < TICKET_USABLE_MS);
      const ticket = tickets.shift() ?? null;
      fetchTickets();
      return ticket;
    }

    /** Tells the server that the clock has started. A failure is reported by finishRun. */
    function startRun(ticket) {
      ticket.started = send({ action: 'start', runId: ticket.id });
      ticket.started.catch(() => {});
    }

    /** Sends a finished run. Resolves to the server's own { score, place }. */
    async function finishRun(ticket, picks) {
      await ticket.started;
      return send({ action: 'finish', runId: ticket.id, playerId, picks, initials });
    }

    /** Puts initials on this player's unsigned runs, and on every later one. */
    async function sign(newInitials) {
      await send({ action: 'sign', playerId, initials: newInitials });
      initials = newInitials;
      store.set('rr-initials', initials);
    }

    const loadBoard = async () => (await send({ action: 'board', fingerprint, playerId })).entries;

    return { fetchTickets, takeTicket, startRun, finishRun, sign, loadBoard, hasSigned: () => Boolean(initials) };
  }

  return { create };
})();
