import React from 'react';

const PATHS: Record<string, React.ReactNode> = {
    today: <><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
    battery: <><rect x="2" y="7" width="16" height="10" rx="3" /><path d="M21 10.5v3" /><rect x="4.5" y="9.5" width="7" height="5" rx="1.5" fill="currentColor" stroke="none" /></>,
    analysis: <><path d="M5 19v-7M12 19V5M19 19v-4" /><path d="M3 21h18" /></>,
    people: <><circle cx="9" cy="8" r="3.2" /><path d="M3.2 20c0-3.2 2.6-5.2 5.8-5.2s5.8 2 5.8 5.2" /><circle cx="17.4" cy="9" r="2.4" /><path d="M17 14.6c2.2.2 3.8 1.8 3.8 4" /></>,
    settings: <><path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h10M18 17h2" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="12" r="2" /><circle cx="16" cy="17" r="2" /></>,
    win: <><path d="M8 4h8v5a4 4 0 0 1-8 0z" /><path d="M8 5.5H5.2V8a3 3 0 0 0 2.8 3M16 5.5h2.8V8a3 3 0 0 1-2.8 3" /><path d="M12 13v4M8.5 20h7" /></>,
    feel: <><path d="M12 20.2S4.6 15.6 4.6 10.6A4.1 4.1 0 0 1 12 8a4.1 4.1 0 0 1 7.4 2.6c0 5-7.4 9.6-7.4 9.6z" /></>,
    lesson: <><path d="M12 3.2a6.2 6.2 0 0 0-3.6 11.2V17h7.2v-2.6A6.2 6.2 0 0 0 12 3.2z" /><path d="M9.6 20h4.8" /></>,
    kind: <><path d="M4.4 12h15.2v8H4.4z" /><path d="M2.6 8.4h18.8V12H2.6z" /><path d="M12 8.4V20" /><path d="M12 8.4C10.8 5 7.4 5.4 7.4 7.2s2.8 1.2 4.6 1.2c1.8 0 4.6.6 4.6-1.2s-3.4-2.2-4.6 1.2z" /></>,
    bad: <><path d="M7.2 14.4h9.6a4.8 4.8 0 1 0-9.6 0z" /><path d="M7 18.4l-1 2M12 18.4v2M17 18.4l1 2" /></>,
    warn: <><path d="M12 3.6 21 20H3z" /><path d="M12 9.6v4.8M12 17.2v.4" /></>,
    fact: <><path d="M4.6 5.2A1.6 1.6 0 0 1 6.2 3.6h13v16.8H6.2a1.6 1.6 0 0 0-1.6 1.6z" /><path d="M8.4 7.8h6.4" /></>,
    note: <><path d="M4.4 19.6l4-1 9.2-9.2-3-3-9.2 9.2z" /><path d="M13.8 6.2l3 3" /></>,
    voice: <><rect x="9" y="3" width="6" height="10.4" rx="3" /><path d="M5.4 11.4a6.6 6.6 0 0 0 13.2 0" /><path d="M12 18v3" /></>,
    video: <><rect x="2.8" y="6.4" width="12.4" height="11.2" rx="3" /><path d="M15.2 10.4l6-2.8v8.8l-6-2.8z" /></>,
    photo: <><rect x="3" y="5" width="18" height="14" rx="3" /><circle cx="9" cy="10.4" r="1.8" /><path d="M5.4 18.4l4.6-4.6 3.6 3.6 2.6-2.6 2.8 2.8" /></>,
    link: <><path d="M10.6 13.4a3.6 3.6 0 0 0 5.1 0l2.7-2.7a3.6 3.6 0 0 0-5.1-5.1l-1.4 1.4" /><path d="M13.4 10.6a3.6 3.6 0 0 0-5.1 0l-2.7 2.7a3.6 3.6 0 0 0 5.1 5.1l1.4-1.4" /></>,
    close: <><path d="M6 6l12 12M18 6L6 18" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    check: <><path d="M5 12.5l4.4 4.4L19 7" /></>,
    up: <><path d="M12 19V5M6 11l6-6 6 6" /></>,
    down: <><path d="M12 5v14M6 13l6 6 6-6" /></>,
    trash: <><path d="M4.6 7h14.8M9.4 7V4.6h5.2V7M6.8 7l1 13h8.4l1-13" /></>,
};

export function Icon({ name, size = 22 }: { name: keyof typeof PATHS | string; size?: number }) {
    return <svg className="mj-icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{PATHS[name] ?? null}</svg>;
}
