// Pure data model for the journal: dates, years, keys, backup format.
// No React here, so the calendar and storage rules can be tested on their own.

export type Mood = 1 | 2 | 3 | 4 | 5 | 6;

export type Entry = {
    m?: Mood;
    win?: string;
    feel?: string;
    lesson?: string;
    kind?: string;
    bad?: string;
    fact?: string;
    note?: string;
    /** Links to photos kept outside the app, stored as text. At most MAX_IMAGE_LINKS. */
    imgs?: string[];
};

export type MonthMap = Record<string, Entry>;
export type Person = { id: string; name: string; note?: string };
export type People = { up: Person[]; down: Person[] };
export type BatteryState = { points: number; done: string[] };
export type Setup = { seen: boolean };

export type JournalData = {
    entries: Record<string, Entry>;
    people: People;
    battery: BatteryState;
};

export const FIELD_KEYS: (keyof Entry)[] = ['win', 'feel', 'lesson', 'kind', 'bad', 'fact', 'note'];

/** A day keeps at most this many image links. */
export const MAX_IMAGE_LINKS = 3;

/**
 * A link is stored only when it is a complete http or https address, so every
 * saved link opens something when the day is opened again.
 */
export function isImageLink(value: string): boolean {
    const text = value.trim();
    if (!text || text.length > 2048 || /\s/.test(text)) return false;
    try {
        const url = new URL(text);
        return (url.protocol === 'http:' || url.protocol === 'https:') && url.hostname.includes('.');
    } catch {
        return false;
    }
}

/** Trims, drops anything that is not an http(s) link, removes repeats and caps the list. */
export function cleanImageLinks(value: unknown): string[] {
    if (!Array.isArray(value)) return [];
    const links: string[] = [];
    for (const item of value) {
        if (typeof item !== 'string') continue;
        const text = item.trim();
        if (!isImageLink(text) || links.includes(text)) continue;
        links.push(text);
        if (links.length >= MAX_IMAGE_LINKS) break;
    }
    return links;
}

/** The part of a link a person recognises, such as photos.google.com. */
export function linkHost(url: string): string {
    try {
        return new URL(url).hostname.replace(/^www\./, '');
    } catch {
        return url;
    }
}

/**
 * The mood scale, best to worst. Each swatch carries the ink that stays readable
 * on it, so a day's number never washes out against its colour.
 */
export const MOODS: { v: Mood; label: string; color: string; ink: string }[] = [
    { v: 1, label: 'أحسن', color: '#1e9e63', ink: '#221a33' },
    { v: 2, label: 'كويس', color: '#7ab23a', ink: '#221a33' },
    { v: 3, label: 'عادي', color: '#9aa6b4', ink: '#221a33' },
    { v: 4, label: 'مش تمام', color: '#ecc52c', ink: '#221a33' },
    { v: 5, label: 'وحش', color: '#e2653c', ink: '#221a33' },
    { v: 6, label: 'أسوأ', color: '#9c2f2a', ink: '#ffffff' },
];

export const MONTH_NAMES = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
export const WEEKDAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
export const WEEKDAYS_SHORT = ['أحد', 'اتنين', 'تلات', 'أربع', 'خميس', 'جمعة', 'سبت'];

/** Years the journal offers. Adding a year here adds 12 storage keys. */
export const YEARS: number[] = [2026, 2027];

/** The store keeps at most 32 keys / 64 KiB for the whole File. */
export const STORAGE_LIMIT_BYTES = 64 * 1024;
export const STORAGE_LIMIT_KEYS = 32;

const DIGITS = '٠١٢٣٤٥٦٧٨٩';

/** Arabic-Indic digits, used everywhere in the interface. */
export function d(value: number | string): string {
    return String(value).replace(/[0-9]/g, (digit) => DIGITS[Number(digit)]);
}

export function pad2(value: number): string {
    return value < 10 ? `0${value}` : String(value);
}

export function dateKey(year: number, month: number, day: number): string {
    return `${year}-${pad2(month)}-${pad2(day)}`;
}

export function todayKey(): string {
    const now = new Date();
    return dateKey(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

export function currentYear(): number {
    return new Date().getFullYear();
}

export function yearOf(key: string): number {
    return Number(key.slice(0, 4));
}

export function monthOf(key: string): number {
    return Number(key.slice(5, 7));
}

export function daysInMonth(year: number, month: number): number {
    return new Date(year, month, 0).getDate();
}

export function daysInYear(year: number): number {
    return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0 ? 366 : 365;
}

/** 0 = Sunday */
export function weekdayOf(year: number, month: number, day: number): number {
    return new Date(year, month - 1, day).getDay();
}

export function longDate(key: string): string {
    const [y, m, day] = key.split('-').map(Number);
    return `${WEEKDAYS[weekdayOf(y, m, day)]} ${d(day)} ${MONTH_NAMES[m - 1]} ${d(y)}`;
}

export function shortDate(key: string): string {
    const [y, m, day] = key.split('-').map(Number);
    return `${d(day)} ${MONTH_NAMES[m - 1]} ${d(y)}`;
}

export function moodColor(mood?: Mood): string | undefined {
    return MOODS.find((item) => item.v === mood)?.color;
}

export function moodInk(mood?: Mood): string | undefined {
    return MOODS.find((item) => item.v === mood)?.ink;
}

export function isEmptyEntry(entry: Entry | undefined): boolean {
    if (!entry) return true;
    if (entry.m) return false;
    if (entry.imgs && entry.imgs.length > 0) return false;
    return FIELD_KEYS.every((key) => !(entry[key] || '').trim());
}

/** One storage key per month, so no single value gets near the 16 KiB per-key limit. */
export const MONTH_KEY_PREFIX = 'mj.v1.e.';

export function monthKey(year: number, month: number): string {
    return `${MONTH_KEY_PREFIX}${year}-${pad2(month)}`;
}

export const MONTH_KEYS: { key: string; year: number; month: number }[] = YEARS.flatMap((year) =>
    Array.from({ length: 12 }, (_, index) => ({ key: monthKey(year, index + 1), year, month: index + 1 })),
);

export const GLOBAL_KEYS = {
    people: 'mj.v1.people',
    battery: 'mj.v1.battery',
    setup: 'mj.v1.setup',
};

/** Every key the app writes. Used to report how much of the store the journal uses. */
export const ALL_KEYS: string[] = [...MONTH_KEYS.map((month) => month.key), GLOBAL_KEYS.people, GLOBAL_KEYS.battery, GLOBAL_KEYS.setup];

/** How many days of ticked activities the battery remembers. */
export const BATTERY_KEEP_DAYS = 60;

/**
 * Keeps only recent, well-formed `<day>|<activity>` marks, so the battery's list
 * cannot grow past the File's 64 KiB budget.
 */
export function pruneBatteryDone(done: string[], today: string): string[] {
    const [year, month, day] = today.split('-').map(Number);
    const cutoff = new Date(year, month - 1, day - BATTERY_KEEP_DAYS);
    const limit = dateKey(cutoff.getFullYear(), cutoff.getMonth() + 1, cutoff.getDate());
    return done.filter((item) => {
        const stamp = item.slice(0, 10);
        return /^\d{4}-\d{2}-\d{2}$/.test(stamp) && stamp >= limit && item.slice(10, 11) === '|';
    });
}

export const EMPTY_PEOPLE: People = { up: [], down: [] };
export const DEFAULT_BATTERY: BatteryState = { points: 45, done: [] };

export function byteLength(value: unknown): number {
    try {
        return new TextEncoder().encode(JSON.stringify(value)).length;
    } catch {
        return 0;
    }
}

/** The whole journal as one copyable text block. */
export function formatBackup(data: JournalData): string {
    return JSON.stringify({
        app: 'mood-journal',
        version: 1,
        exportedAt: new Date().toISOString(),
        entries: data.entries,
        people: data.people,
        battery: data.battery,
    });
}

export type BackupResult = { ok: true; data: JournalData; days: number } | { ok: false; error: string };

const ENTRY_KEYS = new Set<string>(['m', 'imgs', ...FIELD_KEYS]);

function cleanEntry(value: unknown): Entry | null {
    if (!value || typeof value !== 'object') return null;
    const source = value as Record<string, unknown>;
    const entry: Entry = {};
    const mood = Number(source.m);
    if (mood >= 1 && mood <= 6) entry.m = Math.round(mood) as Mood;
    for (const key of FIELD_KEYS) {
        const text = source[key];
        if (typeof text === 'string' && text.trim()) entry[key] = text.slice(0, 2000);
    }
    const imgs = cleanImageLinks(source.imgs);
    if (imgs.length) entry.imgs = imgs;
    if (Object.keys(entry).every((key) => !ENTRY_KEYS.has(key))) return null;
    return isEmptyEntry(entry) ? null : entry;
}

/** Reads a pasted backup. Rejects anything that is not this app's own format. */
export function parseBackup(text: string): BackupResult {
    let raw: unknown;
    try {
        raw = JSON.parse(text.trim());
    } catch {
        return { ok: false, error: 'النص ده مش نسخة احتياطية صالحة. اتأكد إنك لصقت الكود كله زي ما هو.' };
    }
    if (!raw || typeof raw !== 'object') return { ok: false, error: 'النص ده مش نسخة احتياطية صالحة.' };
    const source = raw as Record<string, unknown>;
    if (source.app !== 'mood-journal') return { ok: false, error: 'الكود ده مش من التطبيق ده.' };
    const rawEntries = source.entries && typeof source.entries === 'object' ? (source.entries as Record<string, unknown>) : {};
    const entries: Record<string, Entry> = {};
    for (const [key, value] of Object.entries(rawEntries)) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) continue;
        const entry = cleanEntry(value);
        if (entry) entries[key] = entry;
    }
    const rawPeople = source.people && typeof source.people === 'object' ? (source.people as Record<string, unknown>) : {};
    const readPeople = (list: unknown): Person[] => (Array.isArray(list) ? list : [])
        .filter((item): item is Record<string, unknown> => !!item && typeof item === 'object')
        .map((item, index) => ({
            id: typeof item.id === 'string' ? item.id : `p-${index}`,
            name: typeof item.name === 'string' ? item.name.slice(0, 120) : '',
            note: typeof item.note === 'string' ? item.note.slice(0, 2000) : undefined,
        }))
        .filter((person) => person.name.trim().length > 0);
    const rawBattery = source.battery && typeof source.battery === 'object' ? (source.battery as Record<string, unknown>) : {};
    const points = Number(rawBattery.points);
    const battery: BatteryState = {
        points: Number.isFinite(points) ? Math.max(0, Math.min(100, Math.round(points))) : DEFAULT_BATTERY.points,
        done: Array.isArray(rawBattery.done) ? rawBattery.done.filter((item): item is string => typeof item === 'string') : [],
    };
    const days = Object.keys(entries).length;
    if (!days && !readPeople(rawPeople.up).length && !readPeople(rawPeople.down).length) {
        return { ok: false, error: 'النسخة دي فاضية — مفيش فيها أي إدخال ولا أي حد في القايمة.' };
    }
    return {
        ok: true,
        days,
        data: { entries, people: { up: readPeople(rawPeople.up), down: readPeople(rawPeople.down) }, battery },
    };
}
