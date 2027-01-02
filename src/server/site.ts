import { DurableObject } from "cloudflare:workers";
import * as v from "valibot";

import type { Edit } from "#content/edits.ts";
import { SegmentsSchema } from "#content/schema.ts";
import { DEFAULT_SETTINGS, SettingsSchema, withRemoved, type Segment, type Settings } from "#game/index.ts";
import { CreditSchema, type Home } from "#protocol/messages.ts";
import type { Review } from "#protocol/review.ts";
import { takeShare } from "#server/daily-share.ts";
import type { Env } from "#server/env.ts";
import { startFresh } from "#server/fresh-start.ts";
import { Numbers, saudiDay, type Counted } from "#server/numbers.ts";
import type { OwnerContent } from "#server/owner-content.ts";
import { importOldSite } from "#server/owner-import.ts";
import { Reviews } from "#server/reviews.ts";
import { TABLES } from "#server/schema.sql.ts";

const MINUTE_MS = 60_000;
const DAY_MS = 86_400_000;
const BROWSING_MS = 2 * MINUTE_MS;
const ROOM_REPORT_MS = 6 * 60 * MINUTE_MS;
const MOST_ROOMS_TOLD = 40;

const LIMITS = {
  room: { most: 15, within: 15 * MINUTE_MS },
  roomAddress: { most: 60, within: 15 * MINUTE_MS },
  code: { most: 20, within: 15 * MINUTE_MS },
  codeAddress: { most: 60, within: 15 * MINUTE_MS },
  guess: { most: 5, within: 15 * MINUTE_MS },
  // why: a whole gathering is behind one address, and some of them will mistype.
  guessAddress: { most: 40, within: 15 * MINUTE_MS },
  guessRoom: { most: 120, within: 60 * MINUTE_MS },
  pin: { most: 8, within: 15 * MINUTE_MS },
  pinAnywhere: { most: 100, within: 60 * MINUTE_MS },
  review: { most: 40, within: 15 * MINUTE_MS },
  // why: everyone at a gathering is behind the same address, and each of them answers up to four questions.
  reviewAddress: { most: 240, within: 60 * MINUTE_MS },
} as const;

type Limited = keyof typeof LIMITS;

export class Site extends DurableObject<Env> {
  private browsing = new Map<string, number>();
  private readonly reviews: Reviews;
  private readonly numbers: Numbers;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.storage.sql.exec(TABLES);
    startFresh(ctx.storage);
    this.reviews = new Reviews(ctx.storage.sql);
    this.numbers = new Numbers(ctx.storage.sql);
  }

  visit(device: string, isPlaying: boolean): Home {
    const now = Date.now();
    if (isPlaying) this.browsing.delete(device);
    else this.browsing.set(device, now);
    const added = this.sql("INSERT OR IGNORE INTO visitors (day, device) VALUES (?, ?)", saudiDay(now), device);
    if (added.rowsWritten > 0) {
      this.count("visitors");
      this.sql("DELETE FROM visitors WHERE day < ?", saudiDay(now - DAY_MS));
    }
    const { title, tagline } = this.settings();
    return { online: this.online(now), title, tagline, removed: this.removed(), credit: this.credit() };
  }

  count(what: Counted) {
    this.numbers.count(what);
  }

  mayCompare() {
    return takeShare(this.ctx.storage, Date.now());
  }

  reportRoom(code: string, phones: number) {
    if (phones === 0) this.sql("DELETE FROM rooms WHERE code = ?", code);
    else this.sql("INSERT OR REPLACE INTO rooms VALUES (?, ?, ?)", code, phones, Date.now());
  }

  // what: the games that have phones in them, the latest first.
  openRooms() {
    const since = Date.now() - ROOM_REPORT_MS;
    const query = "SELECT code FROM rooms WHERE reported_at > ? ORDER BY reported_at DESC LIMIT ?";
    return this.sql<{ code: string }>(query, since, MOST_ROOMS_TOLD)
      .toArray()
      .map(({ code }) => code);
  }

  // what: counts one more try and says whether it is still within the limit.
  allow(what: Limited, who: string) {
    const { most, within } = LIMITS[what];
    const now = Date.now();
    this.sql("DELETE FROM attempts WHERE what = ? AND at < ?", what, now - within);
    if (this.total("SELECT COUNT(*) AS total FROM attempts WHERE what = ? AND who = ?", what, who) >= most)
      return false;
    this.sql("INSERT INTO attempts VALUES (?, ?, ?)", what, who, now);
    return true;
  }

  // why: a guess is counted before it is looked at, or a thousand sent together would all count as the first.
  guess(device: string, caller: string, room: string | null) {
    const isAllowed =
      this.allow("guess", device) &&
      this.allow("guessAddress", caller) &&
      (room === null || this.allow("guessRoom", room));
    const tries = this.total("SELECT COUNT(*) AS total FROM attempts WHERE what = ? AND who = ?", "guess", device);
    return { isAllowed, left: LIMITS.guess.most - tries };
  }

  guessedRight(device: string, caller: string, room: string | null) {
    this.giveBack("guess", device);
    this.giveBack("guessAddress", caller);
    if (room !== null) this.giveBack("guessRoom", room);
  }

  private giveBack(what: Limited, who: string) {
    const last = "SELECT rowid FROM attempts WHERE what = ? AND who = ? ORDER BY at DESC LIMIT 1";
    this.sql(`DELETE FROM attempts WHERE rowid IN (${last})`, what, who);
  }

  forgive(what: Limited, who: string) {
    this.sql("DELETE FROM attempts WHERE what = ? AND who = ?", what, who);
  }

  settings(): Settings {
    const saved = v.safeParse(SettingsSchema, this.ctx.storage.kv.get("settings"));
    return saved.success ? saved.output : DEFAULT_SETTINGS;
  }

  saveSettings(settings: Settings) {
    this.ctx.storage.kv.put("settings", settings);
  }

  credit() {
    const saved = v.safeParse(CreditSchema, this.ctx.storage.kv.get("credit"));
    return saved.success ? saved.output : "";
  }

  saveCredit(credit: string) {
    this.ctx.storage.kv.put("credit", credit);
  }

  removed(): Segment[] {
    const saved = v.safeParse(SegmentsSchema, this.ctx.storage.kv.get("removed"));
    return saved.success ? saved.output : [];
  }

  removeSegment(segment: Segment) {
    const removed = withRemoved(this.removed(), segment);
    if (removed === null) return false;
    this.saveRemoved(removed);
    return true;
  }

  bringBack(segment: Segment) {
    this.saveRemoved(this.removed().filter(name => name !== segment));
  }

  contentAfter(version: number | null): OwnerContent | null {
    return version === this.version() ? null : this.content();
  }

  content(): OwnerContent {
    const edits = this.sql<{ id: string; deck: string; item: string | null }>("SELECT id, deck, item FROM edits");
    const images = this.sql<{ id: string }>("SELECT id FROM images ORDER BY added_at");
    return {
      version: this.version(),
      edits: edits.toArray(),
      images: images.toArray().map(({ id }) => id),
      removed: this.removed(),
    };
  }

  saveItems(edits: Edit[]) {
    for (const { deck, item } of edits) {
      this.sql("INSERT OR REPLACE INTO edits VALUES (?, ?, ?)", item.id, deck, JSON.stringify(item));
    }
    this.raiseVersion();
  }

  // why: an item from the bundled bank must be remembered as removed, or it returns with the next release.
  removeItems(deck: string, ids: string[]) {
    for (const id of ids) this.sql("INSERT OR REPLACE INTO edits VALUES (?, ?, NULL)", id, deck);
    this.raiseVersion();
  }

  image(id: string) {
    const [image] = this.sql<{ type: string; bytes: ArrayBuffer }>("SELECT type, bytes FROM images WHERE id = ?", id);
    return image ?? null;
  }

  saveImage(id: string, type: string, bytes: ArrayBuffer) {
    this.sql("INSERT OR IGNORE INTO images VALUES (?, ?, ?, ?)", id, type, bytes, Date.now());
    this.raiseVersion();
  }

  removeImage(id: string) {
    this.sql("DELETE FROM images WHERE id = ?", id);
    this.raiseVersion();
  }

  // why: reading a whole site takes more work than a free Worker may do for one request, and this object may do more.
  importOldSite() {
    return importOldSite(this, this.env.OLD_DATABASE);
  }

  saveReview(review: Review) {
    this.reviews.save(review, saudiDay(Date.now()));
  }

  reviewSummary() {
    return this.reviews.summary();
  }

  removeReviews(id: string | null) {
    this.reviews.remove(id);
  }

  stats() {
    const days = this.numbers.days();
    return { online: this.online(Date.now()), days, plays: this.numbers.plays(this.removed()) };
  }

  private sql<Row extends Record<string, SqlStorageValue>>(query: string, ...values: SqlStorageValue[]) {
    return this.ctx.storage.sql.exec<Row>(query, ...values);
  }

  private total(query: string, ...values: SqlStorageValue[]) {
    return this.sql<{ total: number | null }>(query, ...values).one().total ?? 0;
  }

  private online(now: number) {
    for (const [device, at] of this.browsing) if (at < now - BROWSING_MS) this.browsing.delete(device);
    const playing = this.total("SELECT SUM(phones) AS total FROM rooms WHERE reported_at > ?", now - ROOM_REPORT_MS);
    return playing + this.browsing.size;
  }

  private saveRemoved(removed: Segment[]) {
    this.ctx.storage.kv.put("removed", removed);
    this.raiseVersion();
  }

  private version() {
    return this.ctx.storage.kv.get<number>("version") ?? 0;
  }

  private raiseVersion() {
    this.ctx.storage.kv.put("version", this.version() + 1);
  }
}
