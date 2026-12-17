import React, { useState } from 'react';
import { FileCard, Link, NavLink, Route, Routes } from './kit';
import { d, JournalProvider, longDate, todayKey, useJournal, YEARS } from './store';
import { Icon } from './ui';
import { Today } from './views/Today';
import { EntryDrawer } from './views/Entry';
import { Battery } from './views/Battery';
import { Analysis } from './views/Analysis';
import { People } from './views/People';
import { Settings } from './views/Settings';

const TABS = [
    { to: '/', label: 'اليوم', icon: 'today', end: true },
    { to: '/battery', label: 'بطاريتي', icon: 'battery' },
    { to: '/analysis', label: 'تحليل', icon: 'analysis' },
    { to: '/people', label: 'الناس', icon: 'people' },
    { to: '/settings', label: 'الإعدادات', icon: 'settings' },
];

function Shell() {
    const { ready, saveLabel, confirmed, failed, storage, setup, setupReady, setSetup, year, setYear } = useJournal();
    const [openDay, setOpenDay] = useState<string | null>(null);

    if (setupReady && !setup.seen) {
        return <div className="mj-app">
            <section className="mj-intro">
                <div className="mj-intro-mark"><Icon name="feel" size={34} /></div>
                <h1 className="mj-intro-title">سجل المشاعر</h1>
                <p className="mj-intro-lead">مكان صغير تدوّن فيه اللي زعّلك واللي فرّحك، وتشوف مزاجك على مدار السنة.</p>
                <ul className="mj-intro-list">
                    {confirmed
                        ? <li><Icon name="check" size={18} /> كل اللي بتكتبه بيتحفظ على الجهاز ده، وبيرجع لما تفتح التطبيق تاني.</li>
                        : storage === 'device'
                            ? <li><Icon name="warn" size={18} /> لسه متأكدتش إن الصفحة دي بتحفظ. اكتب يوم، اقفل الصفحة وافتحها تاني، ولو الحفظ مش شغال التطبيق هيقولك.</li>
                            : <li><Icon name="bad" size={18} /> الصفحة اللي إنت فاتحها دلوقتي مش بتسمح للتطبيق يحفظ على الجهاز. اللي بتكتبه بيفضل طول ما الصفحة مفتوحة، وبيروح لما تقفلها.</li>}
                    <li><Icon name="check" size={18} /> مفيش سيرفر، مفيش حساب، ومفيش أي بيانات بتطلع لأي حد.</li>
                    <li><Icon name="check" size={18} /> مفيش وصول لجهات الاتصال ولا للصور غير اللي إنت تختارها.</li>
                </ul>
                <p className="mj-intro-warn">التطبيق فيه نسخة احتياطية في الإعدادات: كود بتنسخه وتحتفظ بيه، وترجّع بيه كل حاجة لو البيانات اتمسحت.</p>
                <button type="button" className="mj-cta mj-cta-wide" onClick={() => setSetup({ seen: true })}>فهمت، يلا نبدأ</button>
            </section>
        </div>;
    }

    return <div className="mj-app">
        <header className="mj-hero">
            <p className="mj-brand">سجل المشاعر</p>
            <p className="mj-hero-date">{longDate(todayKey())}</p>

            <div className="mj-years" role="group" aria-label="السنة">
                {YEARS.map((item) => <button
                    key={item}
                    type="button"
                    className={`mj-year${item === year ? ' is-on' : ''}`}
                    aria-pressed={item === year}
                    onClick={() => setYear(item)}
                >{d(item)}</button>)}
            </div>

            {storage === 'device' && <p className={`mj-save-pill${confirmed && !failed ? ' is-ok' : ''}`}>{saveLabel}</p>}
        </header>

        {storage === 'session' && <div className="mj-store-warn" role="status">
            <Icon name="bad" size={18} />
            <span>
                الكتابة هنا مؤقتة: الصفحة دي مش بتسمح للتطبيق يحفظ على الجهاز، فاللي بتكتبه بيفضل طول ما الصفحة مفتوحة بس.{' '}
                <Link to="/settings" className="mj-warn-link">اعمل نسخة احتياطية</Link> عشان يفضل معاك.
            </span>
        </div>}

        <nav className="mj-tabs" aria-label="أقسام التطبيق">
            {TABS.map((tab) => <NavLink key={tab.to} to={tab.to} end={tab.end} className="mj-tab">
                <Icon name={tab.icon} size={22} />
                <span>{tab.label}</span>
            </NavLink>)}
        </nav>

        <main className="mj-main">
            <Routes>
                <Route path="/" element={<Today onOpen={setOpenDay} />} />
                <Route path="/battery" element={<Battery />} />
                <Route path="/analysis" element={<Analysis />} />
                <Route path="/people" element={<People />} />
                <Route path="/settings" element={<Settings />} />
            </Routes>
        </main>

        {openDay && <EntryDrawer key={openDay} dateKey={openDay} onClose={() => setOpenDay(null)} />}
        {!ready && <p className="mj-sr" role="status">بجهّز البيانات</p>}
    </div>;
}

export function App() {
    return <FileCard lang="ar" dir="rtl">
        <JournalProvider>
            <Shell />
        </JournalProvider>
    </FileCard>;
}
