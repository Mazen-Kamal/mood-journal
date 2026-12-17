import React, { createContext, useContext, useState } from 'react';
import { canStoreOnDevice, useLocalState } from './kit';
import {
    ALL_KEYS,
    BatteryState,
    byteLength,
    currentYear,
    DEFAULT_BATTERY,
    EMPTY_PEOPLE,
    Entry,
    formatBackup,
    isEmptyEntry,
    JournalData,
    MonthMap,
    People,
    Setup,
    STORAGE_LIMIT_BYTES,
    YEARS,
    GLOBAL_KEYS,
    MONTH_KEYS,
    monthOf,
    yearOf,
} from './model';

export * from './model';

type LocalState = { ready: boolean; status: string; message: string };

/**
 * A plain browser page keeps its own data, so the journal can be stored on this
 * device without a viewer in between. The check proves storage works instead of
 * assuming it: a page that refuses localStorage reports session-only saving.
 */
export function canPersist(): boolean {
    if (typeof window === 'undefined') return false;
    return canStoreOnDevice();
}

/** 'device' = the viewer stores it; 'session' = only while the page stays open. */
export type StorageMode = 'checking' | 'device' | 'session';

export type Journal = {
    year: number;
    setYear: (year: number) => void;
    entries: Record<string, Entry>;
    setDay: (key: string, entry: Entry) => void;
    daysLogged: (year: number) => number;
    ready: boolean;
    storage: StorageMode;
    saving: boolean;
    confirmed: boolean;
    failed: boolean;
    saveLabel: string;
    people: People;
    setPeople: (next: People) => void;
    battery: BatteryState;
    setBattery: (next: BatteryState) => void;
    setup: Setup;
    setupReady: boolean;
    setSetup: (next: Setup) => void;
    clearAll: () => void;
    replaceAll: (data: JournalData) => void;
    backup: () => string;
    usedBytes: number;
    limitBytes: number;
    usedKeys: number;
};

const JournalContext = createContext<Journal | null>(null);

function defaultYear(): number {
    const now = currentYear();
    return YEARS.includes(now) ? now : YEARS[YEARS.length - 1];
}

export function JournalProvider({ children }: { children: React.ReactNode }) {
    const months = MONTH_KEYS.map((month) => useLocalState<MonthMap>(month.key, {}));
    const [people, setPeople, peopleState] = useLocalState<People>(GLOBAL_KEYS.people, EMPTY_PEOPLE);
    const [battery, setBattery, batteryState] = useLocalState<BatteryState>(GLOBAL_KEYS.battery, DEFAULT_BATTERY);
    const [setup, setSetup, setupState] = useLocalState<Setup>(GLOBAL_KEYS.setup, { seen: false });
    const [year, setYear] = useState<number>(defaultYear);
    // Read during render: storage is available (or not) before the app paints.
    const hostAtLoad: StorageMode = canPersist() ? 'device' : 'session';

    const entries: Record<string, Entry> = {};
    for (const [value] of months) Object.assign(entries, value || {});

    const states: LocalState[] = [...months.map((month) => month[2] as LocalState), peopleState as LocalState, batteryState as LocalState, setupState as LocalState];
    const ready = states.every((state) => state.ready);
    const saving = states.some((state) => state.status === 'saving');
    const failed = states.some((state) => ['invalid', 'unknown', 'error', 'denied'].includes(state.status));
    // 'saved' from a read means the viewer already had this key stored: proof it keeps it.
    const confirmed = states.some((state) => state.status === 'saved');

    // A write that succeeded proves the browser keeps the data.
    const storage: StorageMode = hostAtLoad === 'device' || confirmed ? 'device' : hostAtLoad;

    const saveLabel = saving
        ? 'بحفظ…'
        : failed
            ? 'مش عارف أحفظ آخر تغيير'
            : confirmed
                ? 'محفوظ على الجهاز'
                : ready
                    ? 'الحفظ لسه مش متأكد — اقفل الصفحة وافتحها تاني'
                    : 'بجهّز التخزين…';

    const setDay = (key: string, entry: Entry) => {
        const index = MONTH_KEYS.findIndex((month) => month.year === yearOf(key) && month.month === monthOf(key));
        const setMonth = months[index]?.[1];
        if (!setMonth) return;
        setMonth((previous) => {
            const next: MonthMap = { ...(previous || {}) };
            if (isEmptyEntry(entry)) delete next[key];
            else next[key] = entry;
            return next;
        });
    };

    const clearAll = () => {
        for (const [, setMonth] of months) setMonth({});
        setPeople(EMPTY_PEOPLE);
        setBattery(DEFAULT_BATTERY);
    };

    const replaceAll = (data: JournalData) => {
        const byMonth: Record<string, MonthMap> = {};
        for (const [key, entry] of Object.entries(data.entries)) {
            const month = MONTH_KEYS.find((item) => item.year === yearOf(key) && item.month === monthOf(key));
            if (!month) continue;
            byMonth[month.key] = { ...(byMonth[month.key] || {}), [key]: entry };
        }
        MONTH_KEYS.forEach((month, index) => {
            const setMonth = months[index]?.[1];
            if (setMonth) setMonth(byMonth[month.key] || {});
        });
        setPeople(data.people);
        setBattery(data.battery);
    };

    const backup = () => formatBackup({ entries, people, battery });

    let usedBytes = 0;
    for (const [value] of months) usedBytes += byteLength(value);
    usedBytes += byteLength(people) + byteLength(battery) + byteLength(setup);

    const daysLogged = (which: number) => Object.keys(entries).filter((key) => yearOf(key) === which).length;

    const value: Journal = {
        year,
        setYear,
        entries,
        setDay,
        daysLogged,
        ready,
        storage,
        saving,
        confirmed,
        failed,
        saveLabel,
        people,
        setPeople,
        battery,
        setBattery,
        setup,
        setupReady: setupState.ready,
        setSetup,
        clearAll,
        replaceAll,
        backup,
        usedBytes,
        limitBytes: STORAGE_LIMIT_BYTES,
        usedKeys: ALL_KEYS.length,
    };

    return <JournalContext.Provider value={value}>{children}</JournalContext.Provider>;
}

export function useJournal(): Journal {
    const value = useContext(JournalContext);
    if (!value) throw new Error('JournalProvider missing');
    return value;
}
