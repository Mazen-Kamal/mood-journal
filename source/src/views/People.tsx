import React, { useState } from 'react';
import { Drawer } from '../kit';
import { d, Person, useJournal } from '../store';
import { Icon } from '../ui';

type Side = 'up' | 'down';

const SIDES: { value: Side; label: string; hint: string }[] = [
    { value: 'up', label: 'الناس اللي بترفعك', hint: 'الناس اللي بتحس إنك أحسن بعد ما تقعد معاهم' },
    { value: 'down', label: 'الناس اللي بتسحبك', hint: 'الناس اللي بتاخد من طاقتك' },
];

export function People() {
    const { people, setPeople } = useJournal();
    const [open, setOpen] = useState<Person | null>(null);
    const [askRemove, setAskRemove] = useState(false);

    const openPerson = (person: Person) => {
        setAskRemove(false);
        setOpen(person);
    };

    const add = (side: Side, name: string, note: string) => {
        const person: Person = { id: `p-${Date.now()}`, name, note: note.trim() || undefined };
        setPeople({ ...people, [side]: [...people[side], person] });
    };

    const remove = (person: Person) => {
        setPeople({ up: people.up.filter((item) => item.id !== person.id), down: people.down.filter((item) => item.id !== person.id) });
        setOpen(null);
    };

    return <div className="mj-view">
        <p className="mj-privacy"><Icon name="people" size={18} /> القايمتين دول خاصين بيك وبيفضلوا على جهازك.</p>
        {SIDES.map((side) => <section className="mj-people-block" key={side.value}>
            <div className="mj-people-head">
                <h2 className="mj-h2">{side.label}</h2>
                <span className={`mj-count mj-count-${side.value}`}>{d(people[side.value].length)}</span>
            </div>
            <p className="mj-hint mj-hint-tight">{side.hint}</p>
            {people[side.value].length > 0 && <ul className="mj-people">
                {people[side.value].map((person) => <li key={person.id}>
                    <button type="button" className="mj-person" onClick={() => openPerson(person)}>
                        <span className={`mj-avatar mj-avatar-${side.value}`}>{person.name.slice(0, 1)}</span>
                        <span className="mj-person-text">
                            <span className="mj-person-name">{person.name}</span>
                            {person.note && <span className="mj-person-note">{person.note}</span>}
                        </span>
                        <span className="mj-chev">‹</span>
                    </button>
                </li>)}
            </ul>}
            <AddPerson onAdd={(name, note) => add(side.value, name, note)} />
        </section>)}

        {open && <Drawer name={open.name} detail={people.up.some((item) => item.id === open.id) ? 'من الناس اللي بترفعك' : 'من الناس اللي بتسحبك'} onClose={() => { setAskRemove(false); setOpen(null); }}>
            <div className="mj-drawer">
                <section className="mj-block">
                    <p className="mj-label">ملاحظاتك عنه</p>
                    <p className="mj-person-page-note">{open.note || 'مفيش ملاحظات لسه.'}</p>
                </section>
                <section className="mj-block">
                    <p className="mj-hint">الشخص ده محفوظ على جهازك إنت بس، ومش مربوط بأي جهات اتصال ولا بيتبعت لأي حد.</p>
                </section>
                <section className="mj-block mj-end">
                    {askRemove
                        ? <div className="mj-clear-ask">
                            <p>متأكد إنك عايز تشيل «{open.name}» من القايمة؟ ملاحظاتك عنه هتتمسح معاه.</p>
                            <div className="mj-add-actions">
                                <button type="button" className="mj-danger" onClick={() => { setAskRemove(false); remove(open); }}>أيوه، شيله</button>
                                <button type="button" className="mj-ghost" onClick={() => setAskRemove(false)}>إلغاء</button>
                            </div>
                        </div>
                        : <button type="button" className="mj-danger" onClick={() => setAskRemove(true)}><Icon name="trash" size={18} /> شيل من القايمة</button>}
                </section>
            </div>
        </Drawer>}
    </div>;
}

function AddPerson({ onAdd }: { onAdd: (name: string, note: string) => void }) {
    const [open, setOpen] = useState(false);
    const [name, setName] = useState('');
    const [note, setNote] = useState('');

    if (!open) return <button type="button" className="mj-add" onClick={() => setOpen(true)}><Icon name="plus" size={18} /> ضيف حد</button>;

    const save = () => {
        if (!name.trim()) return;
        onAdd(name.trim(), note);
        setName('');
        setNote('');
        setOpen(false);
    };

    return <div className="mj-add-form">
        <input className="mj-input mj-input-single" value={name} onChange={(event) => setName(event.target.value)} placeholder="الاسم" aria-label="اسم الشخص" />
        <input className="mj-input mj-input-single" value={note} onChange={(event) => setNote(event.target.value)} placeholder="ملاحظة قصيرة (اختياري)" aria-label="ملاحظة" />
        <div className="mj-add-actions">
            <button type="button" className="mj-cta" onClick={save} disabled={!name.trim()}>حفظ</button>
            <button type="button" className="mj-ghost" onClick={() => { setOpen(false); setName(''); setNote(''); }}>إلغاء</button>
        </div>
    </div>;
}
