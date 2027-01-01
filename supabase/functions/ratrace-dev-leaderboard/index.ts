// The leaderboard server. Browsers never send a score: they send when each button was pressed,
// and the run is replayed here with the game's own rules. See LEADERBOARD.md.
import { createClient } from "npm:@supabase/supabase-js@2";
import "../../../js/heirs.js";
import "../../../js/rules.js";

interface RunState {
  dollars: number;
  lifeMs: number;
  family: { spouse: number; kid: number; dog: number; cat: number };
}
type PickLog = [atMs: number, side: number][];
/** One generation. `child` is which child of the last one this is, and null for the first. */
interface Life {
  child: number | null;
  picks: PickLog;
}
interface Rules {
  replay(seed: number, lives: Life[]): RunState[] | null;
  estate(run: RunState): number;
  rulesFingerprint(): string;
}

// rules.js is a plain script that puts itself on globalThis, so TypeScript can't see its type.
const rules = (globalThis as unknown as { RatRaceRules: Rules }).RatRaceRules;
const FINGERPRINT = rules.rulesFingerprint();

const MAX_BODY_BYTES = 64_000;
const MAX_PICKS = 3_000; // in the whole run
const MAX_LIVES = 100;
const MAX_CHILDREN = 1_000;
const FIRST_NAME_COUNT = 24; // in js/names.js
const LAST_BOARD = 4; // one board per generation, and this one also has all the later ones
const MAX_TICKETS_PER_REQUEST = 2;
const TICKETS_PER_HOUR_PER_NETWORK = 600;
const TICKET_LIFETIME_MS = 6 * 60 * 60 * 1000;
const BOARD_LENGTH = 50;
// How far the length of a life may differ from the time that passed on the server's clock.
const MAX_SHORTER_MS = 4_000;
const MAX_LONGER_MS = 120_000; // the clock stands still while a new player reads the signs

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const BLOCKED_INITIALS = new Set([
  "ASS", "CUM", "COK", "COC", "CNT", "DIC", "DIK", "FAG", "FAP", "FCK", "FUC", "FUK", "FUQ", "GAS",
  "JAP", "JIZ", "KKK", "KYS", "NGR", "NIG", "NGA", "PIS", "PUS", "RAP", "SEX", "SHT", "SLT", "TIT", "WTF",
]);

const database = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false } },
);

/** A request that is refused for a reason worth telling the player. */
class Refusal extends Error {
  constructor(readonly code: string, readonly status = 400) {
    super(code);
  }
}

function requireRow<Row>(result: { data: Row; error: { message: string } | null }): Row {
  if (result.error) throw new Error(result.error.message);
  return result.data;
}

// ---- Reading requests ----

function readUuid(value: unknown): string {
  if (typeof value !== "string" || !UUID.test(value)) throw new Refusal("bad-request");
  return value;
}

function readInitials(value: unknown): string {
  if (typeof value !== "string" || !/^[A-Z]{3}$/.test(value)) throw new Refusal("bad-initials");
  if (BLOCKED_INITIALS.has(value)) throw new Refusal("blocked-initials");
  return value;
}

function readWhole(value: unknown, { from, to }: { from: number; to: number }): number {
  if (!Number.isSafeInteger(value) || (value as number) < from || (value as number) > to) throw new Refusal("bad-request");
  return value as number;
}

function readPicks(value: unknown): PickLog {
  if (!Array.isArray(value)) throw new Refusal("bad-request");
  for (const entry of value) {
    const isPick = Array.isArray(entry) && entry.length === 2 &&
      Number.isSafeInteger(entry[0]) && entry[0] >= 0 && (entry[1] === 0 || entry[1] === 1);
    if (!isPick) throw new Refusal("bad-request");
  }
  return value as PickLog;
}

function readLives(value: unknown): Life[] {
  if (!Array.isArray(value) || value.length === 0 || value.length > MAX_LIVES) throw new Refusal("bad-request");
  const lives = value.map((life, index) => ({
    child: index === 0 ? null : readWhole(life?.child, { from: 0, to: MAX_CHILDREN }),
    picks: readPicks(life?.picks),
  }));
  const pickCount = lives.reduce((total, { picks }) => total + picks.length, 0);
  if (lives[0].picks.length === 0 || pickCount > MAX_PICKS) throw new Refusal("bad-request");
  return lives;
}

/** A one-way code for the caller's network, so attempts can be limited without storing addresses. */
async function hashNetwork(request: Request): Promise<string> {
  const address = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  const encoder = new TextEncoder();
  const secret = encoder.encode(Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const key = await crypto.subtle.importKey("raw", secret, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const digest = new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(address)));
  return Array.from(digest.slice(0, 12), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

// ---- Actions ----

async function issueTickets(request: Request, count: number) {
  const networkHash = await hashNetwork(request);
  const anHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const recent = await database.from("ratrace_dev_runs").select("id", { count: "exact", head: true })
    .eq("network_hash", networkHash).gte("issued_at", anHourAgo);
  if (recent.error) throw new Error(`Counting tickets failed: ${recent.error.message}`);
  if ((recent.count ?? 0) >= TICKETS_PER_HOUR_PER_NETWORK) throw new Refusal("too-many-runs", 429);

  const seeds = crypto.getRandomValues(new Uint32Array(count));
  const rows = Array.from(seeds, (seed) => ({
    seed,
    rules_fingerprint: FINGERPRINT,
    network_hash: networkHash,
  }));
  return requireRow(await database.from("ratrace_dev_runs").insert(rows).select("id, seed"));
}

async function handleTickets(request: Request, body: Record<string, unknown>) {
  if (body.fingerprint !== FINGERPRINT) throw new Refusal("different-rules", 409);
  const count = body.count === 1 ? 1 : MAX_TICKETS_PER_REQUEST;
  return { tickets: await issueTickets(request, count) };
}

/** The clock of a life starts. Only the first time counts, because a life can't be added twice. */
async function handleStart(body: Record<string, unknown>) {
  const runId = readUuid(body.runId);
  const life = readWhole(body.life, { from: 0, to: MAX_LIVES - 1 });
  const oldestAllowed = new Date(Date.now() - TICKET_LIFETIME_MS).toISOString();
  const open = requireRow(
    await database.from("ratrace_dev_runs").select("id")
      .eq("id", runId).is("finished_at", null).gte("issued_at", oldestAllowed).maybeSingle(),
  );
  if (!open) throw new Refusal("not-counted");
  const added = await database.from("ratrace_dev_lives").insert({ run_id: runId, life });
  const ALREADY_EXISTS = "23505";
  if (added.error?.code === ALREADY_EXISTS) throw new Refusal("not-counted");
  requireRow(added);
  return {};
}

/** The clock of a life stops, because it ended. */
async function handleEnd(body: Record<string, unknown>) {
  const ended = requireRow(
    await database.from("ratrace_dev_lives").update({ ended_at: new Date().toISOString() })
      .eq("run_id", readUuid(body.runId)).eq("life", readWhole(body.life, { from: 0, to: MAX_LIVES - 1 }))
      .is("ended_at", null).select("life"),
  );
  if (!ended.length) throw new Refusal("not-counted");
  return {};
}

function looksInhuman(picks: PickLog): boolean {
  const MIN_PICKS = 15;
  const FASTEST_HUMAN_MS = 70;
  const STEADIEST_HUMAN_MS = 6;
  if (picks.length < MIN_PICKS) return false;
  const gaps = picks.slice(1).map(([atMs], index) => atMs - picks[index][0]);
  const average = gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length;
  const spread = Math.sqrt(gaps.reduce((sum, gap) => sum + (gap - average) ** 2, 0) / gaps.length);
  return average < FASTEST_HUMAN_MS || spread < STEADIEST_HUMAN_MS;
}

interface LifeTimes {
  started_at: string;
  ended_at: string | null;
}

/** Whether every life took about as long as its own clock says. Time between lives is free: that is for reading the will. */
function didClocksAgree(times: LifeTimes[], runs: RunState[]): boolean {
  if (times.length !== runs.length) return false;
  return times.every(({ started_at, ended_at }, index) => {
    if (!ended_at) return false;
    const passedMs = Date.parse(ended_at) - Date.parse(started_at);
    const isAfterLast = index === 0 || Date.parse(started_at) >= Date.parse(times[index - 1].ended_at!);
    return isAfterLast && passedMs >= runs[index].lifeMs - MAX_SHORTER_MS && passedMs <= runs[index].lifeMs + MAX_LONGER_MS;
  });
}

async function handleFinish(body: Record<string, unknown>) {
  const runId = readUuid(body.runId);
  const playerId = readUuid(body.playerId);
  const lives = readLives(body.lives);
  const firstName = lives.length === 1 ? null : readWhole(body.firstName, { from: 0, to: FIRST_NAME_COUNT - 1 });
  const initials = body.initials == null ? null : readInitials(body.initials);

  const ticket = requireRow(
    await database.from("ratrace_dev_runs").select("seed, finished_at, rules_fingerprint").eq("id", runId).maybeSingle(),
  );
  if (!ticket || ticket.finished_at) throw new Refusal("not-counted");
  if (ticket.rules_fingerprint !== FINGERPRINT) throw new Refusal("different-rules", 409);

  const times: LifeTimes[] = requireRow(
    await database.from("ratrace_dev_lives").select("started_at, ended_at").eq("run_id", runId).order("life"),
  );
  const runs = rules.replay(ticket.seed, lives);
  if (!runs || !didClocksAgree(times, runs)) throw new Refusal("not-counted");

  const last = runs[runs.length - 1];
  const score = rules.estate(last); // only the last estate counts
  const saved = requireRow(
    await database.from("ratrace_dev_runs").update({
      started_at: times[0].started_at,
      finished_at: new Date().toISOString(),
      picks: lives,
      score,
      generation: runs.length,
      first_name: firstName,
      life_ms: last.lifeMs,
      wives: last.family.spouse, // a spouse of any gender; the column is older than that rule
      kids: last.family.kid,
      dogs: last.family.dog,
      player_id: playerId,
      initials,
      is_suspicious: lives.some(({ picks }) => looksInhuman(picks)),
    }).eq("id", runId).is("finished_at", null).select("id"), // a second copy finds nothing to update
  );
  if (!saved.length) throw new Refusal("not-counted");
  return { score, place: await placeOf({ score, playerId, board: Math.min(runs.length, LAST_BOARD) }) };
}

async function placeOf({ score, playerId, board }: { score: number; playerId: string; board: number }): Promise<number> {
  return requireRow(
    await database.rpc("ratrace_dev_place_of", {
      p_fingerprint: FINGERPRINT,
      p_board: board,
      p_last_board: LAST_BOARD,
      p_score: score,
      p_player_id: playerId,
    }),
  );
}

/** Puts initials on all of a player's unsigned runs. Only that player's browser knows the player id. */
async function handleSign(body: Record<string, unknown>) {
  const signed = requireRow(
    await database.from("ratrace_dev_runs").update({ initials: readInitials(body.initials) })
      .eq("player_id", readUuid(body.playerId))
      .not("finished_at", "is", null).is("initials", null).select("id"),
  );
  if (!signed.length) throw new Refusal("not-counted");
  return {};
}

interface BoardRow {
  place: number;
  player_id: string;
  initials: string;
  seed: number;
  score: number;
  life_ms: number;
  wives: number;
  kids: number;
  dogs: number;
  generation: number;
  first_name: number | null;
}

async function handleBoard(body: Record<string, unknown>) {
  if (body.fingerprint !== FINGERPRINT) throw new Refusal("different-rules", 409);
  const board = readWhole(body.board, { from: 1, to: LAST_BOARD });
  const rows: BoardRow[] = requireRow(
    await database.rpc("ratrace_dev_board", { p_fingerprint: FINGERPRINT, p_board: board, p_last_board: LAST_BOARD })
      .limit(BOARD_LENGTH),
  );
  // Player ids stay private: anyone who knew one could sign scores as that player.
  return {
    entries: rows.map(({ player_id, life_ms, wives, first_name, ...entry }) => ({
      ...entry,
      spouses: wives,
      firstName: first_name,
      lifeMs: life_ms,
      isYou: player_id === body.playerId,
    })),
  };
}

// ---- Server ----

function respond(content: unknown, status = 200): Response {
  return Response.json(content, { status, headers: { "Access-Control-Allow-Origin": "*" } });
}

async function route(request: Request): Promise<unknown> {
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) throw new Refusal("bad-request", 413);
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(text);
  } catch {
    throw new Refusal("bad-request");
  }
  switch (body?.action) {
    case "tickets": return await handleTickets(request, body);
    case "start": return await handleStart(body);
    case "end": return await handleEnd(body);
    case "finish": return await handleFinish(body);
    case "sign": return await handleSign(body);
    case "board": return await handleBoard(body);
    default: throw new Refusal("bad-request");
  }
}

Deno.serve(async (request) => {
  // The game sends plain text, which needs no preflight, so there is no OPTIONS handler.
  if (request.method !== "POST") return respond({ error: "bad-request" }, 405);
  try {
    return respond(await route(request));
  } catch (error) {
    if (error instanceof Refusal) return respond({ error: error.code }, error.status);
    console.error("Leaderboard request failed:", error);
    return respond({ error: "server-error" }, 500);
  }
});
