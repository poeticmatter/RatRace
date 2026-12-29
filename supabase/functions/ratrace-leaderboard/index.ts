// The leaderboard server. Browsers never send a score: they send when each button was pressed,
// and the run is replayed here with the game's own rules. See LEADERBOARD.md.
import { createClient } from "npm:@supabase/supabase-js@2";
import "../../../js/rules.js";

interface RunState {
  dollars: number;
  lifeMs: number;
  family: { spouse: number; kid: number; dog: number; cat: number };
}
type PickLog = [atMs: number, side: number][];
interface Rules {
  replay(seed: number, log: PickLog): RunState | null;
  estate(run: RunState): number;
  rulesFingerprint(): string;
}

// rules.js is a plain script that puts itself on globalThis, so TypeScript can't see its type.
const rules = (globalThis as unknown as { RatRaceRules: Rules }).RatRaceRules;
const FINGERPRINT = rules.rulesFingerprint();

const MAX_BODY_BYTES = 64_000;
const MAX_PICKS = 3_000;
const MAX_TICKETS_PER_REQUEST = 2;
const TICKETS_PER_HOUR_PER_NETWORK = 600;
const TICKET_LIFETIME_MS = 6 * 60 * 60 * 1000;
const BOARD_LENGTH = 50;
// How far the run's own length may differ from the time that passed on the server's clock.
const MAX_SHORTER_MS = 4_000;
const MAX_LONGER_MS = 20_000;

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

function readPicks(value: unknown): PickLog {
  if (!Array.isArray(value) || value.length === 0 || value.length > MAX_PICKS) throw new Refusal("bad-request");
  for (const entry of value) {
    const isPick = Array.isArray(entry) && entry.length === 2 &&
      Number.isSafeInteger(entry[0]) && entry[0] >= 0 && (entry[1] === 0 || entry[1] === 1);
    if (!isPick) throw new Refusal("bad-request");
  }
  if (value[0][0] !== 0) throw new Refusal("bad-request"); // the clock starts on the first pick
  return value as PickLog;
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
  const recent = await database.from("ratrace_runs").select("id", { count: "exact", head: true })
    .eq("network_hash", networkHash).gte("issued_at", anHourAgo);
  if (recent.error) throw new Error(`Counting tickets failed: ${recent.error.message}`);
  if ((recent.count ?? 0) >= TICKETS_PER_HOUR_PER_NETWORK) throw new Refusal("too-many-runs", 429);

  const seeds = crypto.getRandomValues(new Uint32Array(count));
  const rows = Array.from(seeds, (seed) => ({
    seed,
    rules_fingerprint: FINGERPRINT,
    network_hash: networkHash,
  }));
  return requireRow(await database.from("ratrace_runs").insert(rows).select("id, seed"));
}

async function handleTickets(request: Request, body: Record<string, unknown>) {
  if (body.fingerprint !== FINGERPRINT) throw new Refusal("different-rules", 409);
  const count = body.count === 1 ? 1 : MAX_TICKETS_PER_REQUEST;
  return { tickets: await issueTickets(request, count) };
}

async function handleStart(body: Record<string, unknown>) {
  const oldestAllowed = new Date(Date.now() - TICKET_LIFETIME_MS).toISOString();
  const started = requireRow(
    await database.from("ratrace_runs").update({ started_at: new Date().toISOString() })
      .eq("id", readUuid(body.runId)).is("started_at", null).gte("issued_at", oldestAllowed)
      .select("id"),
  );
  if (!started.length) throw new Refusal("not-counted");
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

function didClocksAgree(startedAt: string, lifeMs: number): boolean {
  const passedMs = Date.now() - Date.parse(startedAt);
  return passedMs >= lifeMs - MAX_SHORTER_MS && passedMs <= lifeMs + MAX_LONGER_MS;
}

async function handleFinish(body: Record<string, unknown>) {
  const runId = readUuid(body.runId);
  const playerId = readUuid(body.playerId);
  const picks = readPicks(body.picks);
  const initials = body.initials == null ? null : readInitials(body.initials);

  const ticket = requireRow(
    await database.from("ratrace_runs").select("seed, started_at, finished_at, rules_fingerprint")
      .eq("id", runId).maybeSingle(),
  );
  if (!ticket?.started_at || ticket.finished_at) throw new Refusal("not-counted");
  if (ticket.rules_fingerprint !== FINGERPRINT) throw new Refusal("different-rules", 409);

  const run = rules.replay(ticket.seed, picks);
  if (!run || !didClocksAgree(ticket.started_at, run.lifeMs)) throw new Refusal("not-counted");

  const score = rules.estate(run);
  const saved = requireRow(
    await database.from("ratrace_runs").update({
      finished_at: new Date().toISOString(),
      picks,
      score,
      life_ms: run.lifeMs,
      wives: run.family.spouse, // a spouse of any gender; the column is older than that rule
      kids: run.family.kid,
      dogs: run.family.dog,
      cats: run.family.cat,
      player_id: playerId,
      initials,
      is_suspicious: looksInhuman(picks),
    }).eq("id", runId).is("finished_at", null).select("id"), // a second copy finds nothing to update
  );
  if (!saved.length) throw new Refusal("not-counted");
  return { score, place: await placeOf(score, playerId) };
}

async function placeOf(score: number, playerId: string): Promise<number> {
  return requireRow(
    await database.rpc("ratrace_place_of", { p_fingerprint: FINGERPRINT, p_score: score, p_player_id: playerId }),
  );
}

/** Puts initials on all of a player's unsigned runs. Only that player's browser knows the player id. */
async function handleSign(body: Record<string, unknown>) {
  const signed = requireRow(
    await database.from("ratrace_runs").update({ initials: readInitials(body.initials) })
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
  cats: number;
}

async function handleBoard(body: Record<string, unknown>) {
  if (body.fingerprint !== FINGERPRINT) throw new Refusal("different-rules", 409);
  const rows: BoardRow[] = requireRow(
    await database.rpc("ratrace_board", { p_fingerprint: FINGERPRINT }).limit(BOARD_LENGTH),
  );
  // Player ids stay private: anyone who knew one could sign scores as that player.
  return {
    entries: rows.map(({ player_id, life_ms, wives, ...entry }) => ({
      ...entry,
      spouses: wives,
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
