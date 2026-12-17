import React, { useState } from 'react';
import { LineChart } from '../kit';
import { currentYear, d, dateKey, Entry, MONTH_NAMES, shortDate, useJournal, WEEKDAYS_SHORT } from '../store';

type Period = 'week' | 'month' | 'year';

const PERIODS: { value: Period; label: string }[] = [
    { value: 'week', label: 'أسبوعي' },
    { value: 'month', label: 'شهري' },
    { value: 'year', label: 'سنوي' },
];

function joyOf(entry: Entry): number {
    const base = ((6 - (entry.m || 3)) / 5) * 100;
    const bonus = (entry.win ? 6 : 0) + (entry.kind ? 5 : 0);
    return Math.round(Math.max(0, Math.min(100, base + bonus)));
}

function sadnessOf(entry: Entry): number {
    const base = (((entry.m || 3) - 1) / 5) * 100;
    const bonus = entry.bad ? 6 : 0;
    return Math.round(Math.max(0, Math.min(100, base + bonus)));
}

/** The day a period counts back from, kept inside the year being looked at. */
function anchorFor(year: number): Date {
    const now = new Date();
    if (year === now.getFullYear()) return new Date(year, now.getMonth(), now.getDate());
    if (year < now.getFullYear()) return new Date(year, 11, 31);
    return new Date(year, 0, 1);
}

export function Analysis() {
    const { entries, year } = useJournal();
    const [period, setPeriod] = useState<Period>('week');
    const [sendState, setSendState] = useState<'idle' | 'demo'>('idle');

    const points: { x: number; label: string; joy: number; sad: number }[] = [];
    let rangeLabel = '';

    if (period === 'year') {
        rangeLabel = `سنة ${d(year)}`;
        for (let month = 1; month <= 12; month += 1) {
            const prefix = `${year}-${String(month).padStart(2, '0')}-`;
            const withMood = Object.keys(entries).filter((key) => key.startsWith(prefix)).map((key) => entries[key]).filter((entry) => entry.m);
            if (!withMood.length) continue;
            points.push({
                x: month,
                label: MONTH_NAMES[month - 1],
                joy: Math.round(withMood.reduce((sum, entry) => sum + joyOf(entry), 0) / withMood.length),
                sad: Math.round(withMood.reduce((sum, entry) => sum + sadnessOf(entry), 0) / withMood.length),
            });
        }
    } else {
        const span = period === 'week' ? 7 : 30;
        const anchor = anchorFor(year);
        const startOfYear = new Date(year, 0, 1);
        const days: Date[] = [];
        for (let back = span - 1; back >= 0; back -= 1) {
            const date = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() - back);
            if (date >= startOfYear) days.push(date);
        }
        days.forEach((date, index) => {
            const entry = entries[dateKey(date.getFullYear(), date.getMonth() + 1, date.getDate())];
            if (!entry?.m) return;
            points.push({
                x: index + 1,
                label: span === 7 ? WEEKDAYS_SHORT[date.getDay()] : d(date.getDate()),
                joy: joyOf(entry),
                sad: sadnessOf(entry),
            });
        });
        if (days.length) {
            const first = days[0];
            const last = days[days.length - 1];
            rangeLabel = days.length === 1
                ? shortDate(dateKey(first.getFullYear(), first.getMonth() + 1, first.getDate()))
                : `من ${shortDate(dateKey(first.getFullYear(), first.getMonth() + 1, first.getDate()))} لـ ${shortDate(dateKey(last.getFullYear(), last.getMonth() + 1, last.getDate()))}`;
        }
    }

    const logged = points.length;
    const joyData = points.map((point) => ({ x: point.x, label: point.label, value: point.joy, valueLabel: `${d(point.joy)}٪` }));
    const sadData = points.map((point) => ({ x: point.x, label: point.label, value: point.sad, valueLabel: `${d(point.sad)}٪` }));
    const avg = (list: number[]) => (list.length ? Math.round(list.reduce((a, b) => a + b, 0) / list.length) : 0);
    const periodName = PERIODS.find((item) => item.value === period)?.label || '';
    const isFutureYear = year > currentYear();

    return <div className="mj-view">
        <div className="mj-seg" role="tablist" aria-label="المدى الزمني">
            {PERIODS.map((item) => <button
                key={item.value}
                type="button"
                role="tab"
                aria-selected={period === item.value}
                className={`mj-seg-btn${period === item.value ? ' is-on' : ''}`}
                onClick={() => setPeriod(item.value)}
            >{item.label}</button>)}
        </div>

        {rangeLabel && <p className="mj-count-note">الفترة: {rangeLabel}</p>}

        {logged < 2
            ? <div className="mj-empty">
                <p>لسه مفيش بيانات كفاية في الفترة دي.</p>
                <p className="mj-hint">{isFutureYear && period !== 'year'
                    ? 'السنة دي لسه مجتش، فمفيش أيام فيها. جرّب «سنوي» أو ارجع لسنة تانية من فوق.'
                    : 'سجّل مزاجك في يومين على الأقل وهتلاقي المنحنى هنا.'}</p>
            </div>
            : <>
                <div className="mj-stats">
                    <div className="mj-stat"><span className="mj-stat-value">{d(logged)}</span><span className="mj-stat-label">أيام متسجلة</span></div>
                    <div className="mj-stat"><span className="mj-stat-value">{d(avg(points.map((point) => point.joy)))}٪</span><span className="mj-stat-label">متوسط الفرح</span></div>
                    <div className="mj-stat"><span className="mj-stat-value">{d(avg(points.map((point) => point.sad)))}٪</span><span className="mj-stat-label">متوسط الحزن</span></div>
                </div>

                <section className="mj-chart-card">
                    <LineChart label="منحنى الفرح" summary={`${periodName} · من ١٠٠`} data={joyData} range={[0, 100]} xName="اليوم" />
                </section>
                <section className="mj-chart-card">
                    <LineChart label="منحنى الحزن" summary={`${periodName} · من ١٠٠`} data={sadData} range={[0, 100]} xName="اليوم" />
                </section>

                <p className="mj-hint">الفرح بيتحسب من مزاج اليوم ومن الحاجات الحلوة والإنجازات اللي كتبتها. الحزن من المزاج ومن الحاجة الوحشة. الأرقام من إدخالاتك إنت بس.</p>
            </>}

        <section className="mj-send">
            <div className="mj-suggest-head">
                <span className="mj-suggest-badge">الملخص الأسبوعي</span>
                <span className="mj-demo-tag">ديمو</span>
            </div>
            <p className="mj-send-text">الزرار ده شكله بس في النسخة دي. مفيش أي بيانات بتطلع من الجهاز، ومفيش رسالة بتتبعت لأي حد.</p>
            <button
                type="button"
                className="mj-cta mj-cta-wide mj-cta-quiet"
                onClick={() => setSendState('demo')}
                disabled={sendState === 'demo'}
            >
                {sendState === 'demo' ? 'ديمو — مفيش حاجة اتبعتت' : 'إرسال الملخص الأسبوعي'}
            </button>
        </section>
    </div>;
}
