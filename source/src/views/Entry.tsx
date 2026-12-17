import React, { useEffect, useRef, useState } from 'react';
import { Drawer } from '../kit';
import { d, Entry, FIELD_KEYS, isImageLink, linkHost, longDate, MAX_IMAGE_LINKS, MOODS, moodInk, todayKey, useJournal } from '../store';
import { Icon } from '../ui';

type Media = { id: string; kind: 'voice' | 'video' | 'photo'; name: string; url: string };

const FIELDS: { key: keyof Entry; label: string; icon: string; placeholder: string }[] = [
    { key: 'win', label: 'إنجازات', icon: 'win', placeholder: 'إيه اللي قدرت تعمله النهاردة؟' },
    { key: 'feel', label: 'مشاعرك على مدار اليوم', icon: 'feel', placeholder: 'إيه اللي حسّيت بيه من الصبح لحد دلوقتي؟' },
    { key: 'lesson', label: 'درس اتعلمته', icon: 'lesson', placeholder: 'إيه الحاجة اللي اتعلمتها؟' },
    { key: 'kind', label: 'حاجة حلوة حد عملها لك', icon: 'kind', placeholder: 'مين عمل حاجة حلوة معاك؟' },
    { key: 'bad', label: 'حاجة وحشة حصلت', icon: 'bad', placeholder: 'إيه اللي زعّلك؟' },
    { key: 'fact', label: 'معلومة جديدة', icon: 'fact', placeholder: 'إيه الحاجة الجديدة اللي عرفتها؟' },
    { key: 'note', label: 'ملاحظة مكتوبة', icon: 'note', placeholder: 'أي حاجة تانية عايز تكتبها عن اليوم' },
];

const SLOTS: { kind: Media['kind']; label: string; icon: string; accept: string }[] = [
    { kind: 'photo', label: 'صورة', icon: 'photo', accept: 'image/*' },
    { kind: 'voice', label: 'ملاحظة صوتية', icon: 'voice', accept: 'audio/*' },
    { kind: 'video', label: 'فيديو', icon: 'video', accept: 'video/*' },
];

/** What the confirm strip below is about to delete. */
type ClearTarget = 'day' | 'mood' | 'media' | 'links' | keyof Entry | null;

export function EntryDrawer({ dateKey, onClose }: { dateKey: string; onClose: () => void }) {
    const { entries, setDay, saveLabel, confirmed, storage } = useJournal();
    const saveOk = storage === 'device' && confirmed;
    const isFuture = dateKey > todayKey();
    const [draft, setDraft] = useState<Entry>({ ...(entries[dateKey] || {}) });
    const [media, setMedia] = useState<Media[]>([]);
    const [ask, setAsk] = useState<ClearTarget>(null);
    const [cleared, setCleared] = useState('');
    const [linkText, setLinkText] = useState('');
    const [linkError, setLinkError] = useState('');
    const [removedLink, setRemovedLink] = useState<{ url: string; at: number } | null>(null);
    const latest = useRef(draft);
    const closed = useRef(false);
    latest.current = draft;

    useEffect(() => {
        if (closed.current) return;
        const timer = setTimeout(() => setDay(dateKey, latest.current), 700);
        return () => clearTimeout(timer);
    }, [draft, dateKey, setDay]);

    const close = () => {
        if (closed.current) return;
        closed.current = true;
        setDay(dateKey, latest.current);
        onClose();
    };

    const update = (patch: Partial<Entry>) => {
        setDraft((previous) => ({ ...previous, ...patch }));
        setCleared('');
    };

    const filled = (key: keyof Entry) => !!((draft[key] as string) || '').trim();
    const links = draft.imgs || [];
    const hasDay = !!draft.m || FIELD_KEYS.some(filled) || links.length > 0 || media.length > 0;

    const addLink = () => {
        const text = linkText.trim();
        if (!text) {
            setLinkError('الصق لينك الصورة الأول، وبعدين دوس «ضيف اللينك».');
            return;
        }
        if (!isImageLink(text)) {
            setLinkError('اللينك لازم يكون عنوان كامل بيبدأ بـ http:// أو https://. زي اللي بتنسخه من جوجل فوتوز أو درايف. النص ده مش هيتحفظ.');
            return;
        }
        if (links.includes(text)) {
            setLinkError('اللينك ده متضاف خلاص في اليوم ده.');
            return;
        }
        if (links.length >= MAX_IMAGE_LINKS) {
            setLinkError(`الحد ${d(MAX_IMAGE_LINKS)} لينكات في اليوم الواحد. شيل لينك عشان تضيف غيره.`);
            return;
        }
        update({ imgs: [...links, text] });
        setLinkText('');
        setLinkError('');
        setRemovedLink(null);
    };

    const removeLink = (url: string) => {
        const at = links.indexOf(url);
        update({ imgs: links.filter((item) => item !== url) });
        setRemovedLink({ url, at });
        setLinkError('');
    };

    const restoreLink = () => {
        if (!removedLink) return;
        const next = [...links];
        next.splice(Math.max(0, Math.min(removedLink.at, next.length)), 0, removedLink.url);
        update({ imgs: next });
        setRemovedLink(null);
    };
    const moodLabel = MOODS.find((mood) => mood.v === draft.m)?.label;

    const clearDay = () => {
        setDraft({});
        setMedia([]);
        setAsk(null);
        setCleared('اتمسح إدخال اليوم ده كله.');
        setDay(dateKey, {});
    };

    return <Drawer name={longDate(dateKey)} detail={moodLabel ? `مزاج اليوم: ${moodLabel}` : 'لسه من غير مزاج'} onClose={close}>
        <div className="mj-drawer">
            {isFuture && <p className="mj-count-note">ده يوم لسه مجاش. الكتابة فيه مسموحة، وبتبان في التقويم زي أي يوم تاني.</p>}

            <section className="mj-daybar">
                <span className={`mj-save${saveOk ? ' is-ok' : ''}`}>{saveLabel}</span>
                <button type="button" className="mj-danger-ghost" onClick={() => { setAsk('day'); setCleared(''); }} disabled={!hasDay}>
                    <Icon name="trash" size={16} /> امسح إدخال اليوم
                </button>
            </section>
            {ask === 'day' && <ConfirmStrip
                text="هيتشال المزاج وكل الكلام والمرفقات ولينكات الصور اللي في اليوم ده. مش هينفع نرجّعه."
                confirmLabel="أيوه، امسح اليوم"
                onConfirm={clearDay}
                onCancel={() => setAsk(null)}
            />}
            {cleared && <p className="mj-done"><Icon name="check" size={16} /> {cleared}</p>}

            <section className="mj-block">
                <div className="mj-field-head">
                    <Icon name="feel" />
                    <span className="mj-field-title">مزاج اليوم</span>
                    {draft.m && ask !== 'mood' && <button type="button" className="mj-clear" onClick={() => setAsk('mood')}>
                        <Icon name="trash" size={14} /> مسح
                    </button>}
                </div>
                {ask === 'mood' && <ConfirmStrip
                    text="تمسح مزاج اليوم ده؟ اليوم هيفضل زي ما هو، بس من غير لون في التقويم."
                    confirmLabel="أيوه، امسح المزاج"
                    onConfirm={() => { update({ m: undefined }); setAsk(null); }}
                    onCancel={() => setAsk(null)}
                />}
                <div className="mj-moods">
                    {MOODS.map((mood) => <button
                        key={mood.v}
                        type="button"
                        className={`mj-mood${draft.m === mood.v ? ' is-on' : ''}`}
                        style={draft.m === mood.v ? { background: mood.color, color: mood.ink } : undefined}
                        aria-pressed={draft.m === mood.v}
                        onClick={() => update({ m: draft.m === mood.v ? undefined : mood.v })}
                    >
                        <span className="mj-mood-dot" style={{ background: mood.color }} />
                        {mood.label}
                    </button>)}
                </div>
                <p className="mj-hint mj-hint-tight">من الأحسن (أخضر) للأسوأ (أحمر غامق). لون اليوم في التقويم بياخده من هنا.</p>
            </section>

            {FIELDS.map((field) => <section className="mj-block" key={field.key}>
                <div className="mj-field-head">
                    <Icon name={field.icon} />
                    <label className="mj-field-title" htmlFor={`f-${field.key}`}>{field.label}</label>
                    {filled(field.key) && ask !== field.key && <button type="button" className="mj-clear" onClick={() => setAsk(field.key)}>
                        <Icon name="trash" size={14} /> مسح
                    </button>}
                </div>
                {ask === field.key && <ConfirmStrip
                    text={`تمسح «${field.label}» من اليوم ده؟`}
                    confirmLabel="أيوه، امسحه"
                    onConfirm={() => { update({ [field.key]: '' } as Partial<Entry>); setAsk(null); }}
                    onCancel={() => setAsk(null)}
                />}
                <textarea
                    id={`f-${field.key}`}
                    className="mj-input"
                    rows={field.key === 'note' ? 3 : 2}
                    value={(draft[field.key] as string) || ''}
                    placeholder={field.placeholder}
                    onChange={(event) => update({ [field.key]: event.target.value } as Partial<Entry>)}
                />
            </section>)}

            <section className="mj-block">
                <div className="mj-field-head">
                    <Icon name="photo" />
                    <span className="mj-field-title">مرفقات اليوم</span>
                    {media.length > 0 && ask !== 'media' && <button type="button" className="mj-clear" onClick={() => setAsk('media')}>
                        <Icon name="trash" size={14} /> مسح الكل
                    </button>}
                </div>
                {ask === 'media' && <ConfirmStrip
                    text="تمسح المرفقات اللي في اليوم ده؟"
                    confirmLabel="أيوه، امسحهم"
                    onConfirm={() => { setMedia([]); setAsk(null); }}
                    onCancel={() => setAsk(null)}
                />}
                <div className="mj-note-warn">
                    <Icon name="warn" size={18} />
                    <span>الصور والصوت والفيديو <strong>مش بيتحفظوا</strong>. مساحة التطبيق ٦٤ ك.ب بس، فالمرفقات بتفضل في الجلسة دي وبس وبتتمسح لما تقفل الصفحة. النصوص ولينكات الصور هي اللي بتتحفظ.</span>
                </div>
                <div className="mj-slots">
                    {SLOTS.map((slot) => <AttachSlot
                        key={slot.kind}
                        label={slot.label}
                        icon={slot.icon}
                        accept={slot.accept}
                        item={media.find((item) => item.kind === slot.kind)}
                        onPick={(file) => setMedia((previous) => [
                            ...previous.filter((item) => item.kind !== slot.kind),
                            { id: `${slot.kind}-${Date.now()}`, kind: slot.kind, name: file.name, url: URL.createObjectURL(file) },
                        ])}
                        onRemove={() => setMedia((previous) => previous.filter((item) => item.kind !== slot.kind))}
                    />)}
                </div>
            </section>

            <section className="mj-block">
                <div className="mj-field-head">
                    <Icon name="link" />
                    <span className="mj-field-title">لينك الصورة</span>
                    <span className="mj-link-count">{d(links.length)} من {d(MAX_IMAGE_LINKS)}</span>
                    {links.length > 0 && ask !== 'links' && <button type="button" className="mj-clear" onClick={() => setAsk('links')}>
                        <Icon name="trash" size={14} /> مسح الكل
                    </button>}
                </div>
                {ask === 'links' && <ConfirmStrip
                    text="تمسح كل لينكات الصور اللي في اليوم ده؟"
                    confirmLabel="أيوه، امسحهم"
                    onConfirm={() => { update({ imgs: [] }); setAsk(null); setRemovedLink(null); setLinkError(''); }}
                    onCancel={() => setAsk(null)}
                />}
                <p className="mj-hint mj-hint-tight mj-link-lead">الصورة نفسها مش بتتحفظ جوه التطبيق، بس اللينك بيتحفظ كنص مع اليوم وبيفضل بعد ما تقفل الصفحة. الصق لينك من جوجل فوتوز أو درايف أو أي لينك صورة بيبدأ بـ http أو https.</p>
                {links.length > 0 && <ul className="mj-links">
                    {links.map((url) => <li key={url} className="mj-link-row">
                        <span className="mj-link-thumb" aria-hidden="true">
                            <Icon name="photo" size={18} />
                            <img
                                src={url}
                                alt=""
                                loading="lazy"
                                referrerPolicy="no-referrer"
                                onError={(event) => { event.currentTarget.style.display = 'none'; }}
                            />
                        </span>
                        <a className="mj-link-open" href={url} target="_blank" rel="noopener noreferrer">
                            <span className="mj-link-host">{linkHost(url)}</span>
                            <span className="mj-link-url">{url}</span>
                        </a>
                        <button type="button" className="mj-slot-remove" onClick={() => removeLink(url)} aria-label={`شيل لينك ${linkHost(url)}`}>
                            <Icon name="close" size={16} />
                        </button>
                    </li>)}
                </ul>}
                {removedLink && <p className="mj-done mj-link-undo">
                    <Icon name="check" size={16} /> اتشال اللينك.
                    <button type="button" className="mj-undo" onClick={restoreLink}>رجّعه</button>
                </p>}
                {links.length < MAX_IMAGE_LINKS && <div className="mj-link-add">
                    <input
                        type="url"
                        inputMode="url"
                        dir="ltr"
                        className="mj-input mj-link-input"
                        value={linkText}
                        placeholder="https://..."
                        aria-label="لينك الصورة"
                        aria-invalid={!!linkError}
                        onChange={(event) => { setLinkText(event.target.value); setLinkError(''); setRemovedLink(null); }}
                        onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addLink(); } }}
                    />
                    <button type="button" className="mj-cta mj-link-btn" onClick={addLink}>ضيف اللينك</button>
                </div>}
                {linkError && <p className="mj-error" role="alert"><Icon name="bad" size={16} /> {linkError}</p>}
                {links.length >= MAX_IMAGE_LINKS && <p className="mj-hint mj-hint-tight">وصلت للحد الأقصى. شيل لينك عشان تضيف واحد تاني.</p>}
            </section>
        </div>
    </Drawer>;
}

function ConfirmStrip({ text, confirmLabel, onConfirm, onCancel }: {
    text: string;
    confirmLabel: string;
    onConfirm: () => void;
    onCancel: () => void;
}) {
    return <div className="mj-clear-ask" role="group">
        <p>{text}</p>
        <div className="mj-add-actions">
            <button type="button" className="mj-danger" onClick={onConfirm}>{confirmLabel}</button>
            <button type="button" className="mj-ghost" onClick={onCancel}>إلغاء</button>
        </div>
    </div>;
}

function AttachSlot({ label, icon, accept, item, onPick, onRemove }: {
    label: string;
    icon: string;
    accept: string;
    item?: Media;
    onPick: (file: File) => void;
    onRemove: () => void;
}) {
    const input = useRef<HTMLInputElement>(null);
    return <div className="mj-slot">
        <input
            ref={input}
            type="file"
            accept={accept}
            className="mj-file"
            onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) onPick(file);
                event.target.value = '';
            }}
        />
        {item
            ? <div className="mj-slot-filled">
                {item.kind === 'photo' && <img className="mj-thumb" src={item.url} alt="" />}
                {item.kind === 'video' && <video className="mj-thumb" src={item.url} controls playsInline />}
                {item.kind === 'voice' && <audio className="mj-audio" src={item.url} controls />}
                <div className="mj-slot-foot">
                    <span className="mj-slot-name">{label}</span>
                    <button type="button" className="mj-slot-remove" onClick={onRemove} aria-label={`شيل ${label}`}><Icon name="close" size={16} /></button>
                </div>
            </div>
            : <button type="button" className="mj-slot-add" onClick={() => input.current?.click()}>
                <Icon name={icon} size={20} />
                <span>{label}</span>
            </button>}
    </div>;
}
