import React from 'react';
import { d, pruneBatteryDone, todayKey, useJournal } from '../store';
import { Icon } from '../ui';

const ACTIVITIES = [
    { id: 'sport', label: 'رياضة', points: 10 },
    { id: 'walk', label: 'مشي نص ساعة', points: 8 },
    { id: 'read', label: 'قراية', points: 8 },
    { id: 'sleep', label: 'نوم بدري', points: 8 },
    { id: 'friend', label: 'كلام مع حد قريب', points: 10 },
    { id: 'focus', label: 'شغل مركّز', points: 8 },
    { id: 'calm', label: 'تأمل أو صلاة', points: 6 },
    { id: 'sun', label: 'شمس وهوا', points: 6 },
];

const SUGGESTIONS = [
    'امشي ١٠ دقايق من غير الموبايل في إيدك',
    'اتصل بواحد صاحبك ما كلمتوش من فترة',
    'اكتب ٣ حاجات إنت شاكر عليها',
    'نام قبل ١٢ بالليل النهاردة',
    'اقعد في الشمس ١٠ دقايق',
    'اقرا ٥ صفحات وبس',
    'اقفل الإشعارات لمدة ساعة',
];

export function Battery() {
    const { battery, setBattery } = useJournal();
    const today = todayKey();
    const points = Math.max(0, Math.min(100, battery.points));
    // Marks are stored as `<day>|<activity>`, so a tick only counts for the day it was made.
    const done = new Set(
        battery.done
            .filter((mark) => mark.startsWith(`${today}|`))
            .map((mark) => mark.slice(today.length + 1)),
    );
    const suggestion = SUGGESTIONS[new Date().getDate() % SUGGESTIONS.length];
    const suggestionDone = done.has('suggestion');

    const add = (id: string, amount: number) => {
        if (done.has(id)) return;
        setBattery({
            points: Math.min(100, points + amount),
            done: [...pruneBatteryDone(battery.done, today), `${today}|${id}`],
        });
    };

    return <div className="mj-view">
        <div className="mj-battery-card">
            <p className="mj-eyebrow">بطاريتي</p>
            <div className="mj-battery-shell" role="img" aria-label={`البطارية ${d(points)} من ١٠٠`}>
                <div className="mj-battery-fill" style={{ width: `${points}%` }} />
                <span className="mj-battery-value">{d(points)}</span>
            </div>
            <p className="mj-battery-note">بتزيد لما تختار حاجة عملتها، مرة واحدة في اليوم. مفيش خصم ومفيش عقاب.</p>
        </div>

        <section className="mj-suggest">
            <div className="mj-suggest-head">
                <span className="mj-suggest-badge">اقتراح النهاردة</span>
                <span className="mj-demo-tag">ديمو</span>
            </div>
            <p className="mj-suggest-text">{suggestion}</p>
            <button
                type="button"
                className={`mj-cta mj-cta-wide${suggestionDone ? ' is-done' : ''}`}
                disabled={suggestionDone}
                onClick={() => add('suggestion', 10)}
            >
                {suggestionDone ? <><Icon name="check" size={18} /> اتعملت النهاردة</> : 'عملتها'}
            </button>
        </section>

        <section>
            <h2 className="mj-h2">اختار اللي عملته</h2>
            <div className="mj-acts">
                {ACTIVITIES.map((activity) => {
                    const isDone = done.has(activity.id);
                    return <button
                        key={activity.id}
                        type="button"
                        className={`mj-act${isDone ? ' is-done' : ''}`}
                        disabled={isDone}
                        onClick={() => add(activity.id, activity.points)}
                    >
                        <span className="mj-act-label">{activity.label}</span>
                        <span className="mj-act-points">{isDone ? <Icon name="check" size={16} /> : `+${d(activity.points)}`}</span>
                    </button>;
                })}
            </div>
            <p className="mj-hint">كل نشاط بيتحسب مرة واحدة في اليوم، والنشاط اللي عملته امبارح مبيتحسبش النهاردة تاني. البطارية بتفضل زي ما هي لو ماعملتش حاجة.</p>
        </section>
    </div>;
}
