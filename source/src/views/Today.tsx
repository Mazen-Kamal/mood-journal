import React from 'react';
import { currentYear, d, dateKey, daysInMonth, daysInYear, MOODS, MONTH_NAMES, moodColor, moodInk, todayKey, WEEKDAYS_SHORT, weekdayOf, useJournal, YEARS } from '../store';

export function Today({ onOpen }: { onOpen: (key: string) => void }) {
    const { year, entries, daysLogged } = useJournal();
    const today = todayKey();
    const thisYear = currentYear();
    const isThisYear = year === thisYear;
    const logged = daysLogged(year);
    const firstDay = dateKey(year, 1, 1);

    return <div className="mj-view">
        <div className="mj-today-head">
            <div>
                <p className="mj-eyebrow">سنة {d(year)}</p>
                <h2 className="mj-h2">كل يوم بلونه</h2>
            </div>
            <button type="button" className="mj-cta" onClick={() => onOpen(isThisYear ? today : firstDay)}>
                {isThisYear ? 'سجّل النهاردة' : `افتح ١ يناير ${d(year)}`}
            </button>
        </div>

        <p className="mj-count-note">
            {logged > 0
                ? <>متسجل {d(logged)} يوم من {d(daysInYear(year))}</>
                : <>لسه مفيش أيام متسجلة في {d(year)}</>}
        </p>

        <div className="mj-key" role="list" aria-label="ألوان المزاج، من الأحسن للأسوأ">
            {MOODS.map((mood) => <div className="mj-key-item" role="listitem" key={mood.v}>
                <span className="mj-key-sw" style={{ background: mood.color }} aria-hidden="true" />
                <span className="mj-key-label">{mood.label}</span>
            </div>)}
        </div>

        <div className="mj-months">
            {MONTH_NAMES.map((name, index) => {
                const month = index + 1;
                const total = daysInMonth(year, month);
                const lead = weekdayOf(year, month, 1);
                return <section className="mj-month" key={`${year}-${name}`}>
                    <h3 className="mj-month-head">{name}</h3>
                    <div className="mj-week" aria-hidden="true">
                        {WEEKDAYS_SHORT.map((day) => <span key={day}>{day}</span>)}
                    </div>
                    <div className="mj-grid">
                        {Array.from({ length: lead }).map((_, blank) => <span key={`b${blank}`} className="mj-cell mj-cell-blank" />)}
                        {Array.from({ length: total }).map((_, dayIndex) => {
                            const day = dayIndex + 1;
                            const key = dateKey(year, month, day);
                            const entry = entries[key];
                            const color = moodColor(entry?.m);
                            const hasText = !!entry && !color;
                            const moodLabel = MOODS.find((mood) => mood.v === entry?.m)?.label;
                            return <button
                                key={key}
                                type="button"
                                className={`mj-cell${color ? ' mj-cell-filled' : ''}${hasText ? ' mj-cell-text' : ''}${key === today ? ' mj-cell-today' : ''}`}
                                style={color ? { background: color, color: moodInk(entry?.m) } : undefined}
                                aria-current={key === today ? 'date' : undefined}
                                aria-label={`${d(day)} ${name}${moodLabel ? `، مزاج ${moodLabel}` : hasText ? '، فيه إدخال' : '، من غير إدخال'}`}
                                onClick={() => onOpen(key)}
                            >{d(day)}</button>;
                        })}
                    </div>
                </section>;
            })}
        </div>

        <p className="mj-hint">دوس على أي يوم تفتح إدخاله. المربع الفاضي يعني اليوم من غير إدخال. فوق في النص تقدر تنقل بين {d(YEARS[0])} و{d(YEARS[YEARS.length - 1])}، وإدخالات كل سنة بتفضل زي ما هي.</p>
    </div>;
}
