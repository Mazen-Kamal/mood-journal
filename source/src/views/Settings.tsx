import React, { useState } from 'react';
import { CopyButton } from '../kit';
import { d, parseBackup, STORAGE_LIMIT_BYTES, STORAGE_LIMIT_KEYS, useJournal, YEARS } from '../store';
import { Icon } from '../ui';

export function Settings() {
    const { entries, clearAll, usedBytes, usedKeys, year, storage, saveLabel, saving, confirmed, failed, daysLogged, backup, replaceAll } = useJournal();
    const [step, setStep] = useState<'idle' | 'ask' | 'done'>('idle');
    const [showBackup, setShowBackup] = useState(false);
    const [code, setCode] = useState('');
    const [restoreStep, setRestoreStep] = useState<'idle' | 'ask' | 'done' | 'error'>('idle');
    const [restoreMessage, setRestoreMessage] = useState('');

    const kilobytes = (bytes: number) => (bytes < 1024 ? `${d(bytes)} بايت` : `${d(Math.round(bytes / 1024))} ك.ب`);
    const usedPercent = Math.min(100, Math.round((usedBytes / STORAGE_LIMIT_BYTES) * 100));
    const totalDays = Object.keys(entries).length;
    const backupText = showBackup ? backup() : '';

    const storageTitle = storage === 'device'
        ? 'التخزين شغال على الجهاز ده'
        : storage === 'session'
            ? 'التخزين مقفول في الصفحة دي'
            : 'بجرّب التخزين…';

    const storageLine = storage === 'device'
        ? (failed ? 'آخر محاولة حفظ فشلت. جرّب تاني، ولو فضلت تفشل اعمل نسخة احتياطية.' : confirmed ? 'آخر حفظ اتأكد. البيانات بترجع لما تفتح التطبيق تاني على نفس الجهاز.' : 'التخزين متاح، وبستنى أول حفظ يتأكد.')
        : storage === 'session'
            ? 'المتصفح بيمنع الصفحة المستضافة إنها تخزن على الجهاز، فكل حاجة هنا عايشة في الجلسة دي بس.'
            : 'بستنى رد العارض.';

    const tryRestore = () => {
        const result = parseBackup(code);
        if (!result.ok) {
            setRestoreStep('error');
            setRestoreMessage(result.error);
            return;
        }
        replaceAll(result.data);
        setRestoreStep('done');
        setRestoreMessage(`اترجعت ${d(result.days)} يوم.`);
        setCode('');
    };

    return <div className="mj-view">
        <section className="mj-card mj-warn">
            <h2 className="mj-h3">{storageTitle}</h2>
            <p>{storageLine}</p>
            <p className="mj-hint">
                التطبيق بيحفظ في تخزين المتصفح على الجهاز نفسه. مفيش سيرفر ومفيش حساب، فالبيانات بتفضل هنا،
                ولو مسحت بيانات المتصفح أو فتحت التطبيق من جهاز تاني هتحتاج ترجّعها بالنسخة الاحتياطية.
            </p>
            <p className={`mj-store-state${confirmed && !failed ? ' is-ok' : ''}`}>
                حالة الحفظ: {saveLabel}{saving ? '' : ''}
            </p>
            <div className="mj-meter" role="img" aria-label={`مستخدم ${d(usedPercent)}٪ من مساحة التخزين`}>
                <span className="mj-meter-fill" style={{ width: `${usedPercent}%` }} />
            </div>
            <p className="mj-hint">
                مستخدم {kilobytes(usedBytes)} من {kilobytes(STORAGE_LIMIT_BYTES)}، و{d(usedKeys)} مفتاح من {d(STORAGE_LIMIT_KEYS)}.
                الحد ده حد التطبيق نفسه، وبما إن اليوم الواحد فيه سبع خانات، ممكن توصله بعد شهور من الكتابة اليومية.
                عشان كده النسخة الاحتياطية تحت مهمة.
            </p>
        </section>

        <section className="mj-card">
            <h2 className="mj-h3">النسخة الاحتياطية</h2>
            <p>دي كود فيه كل إدخالاتك وقايمة الناس. انسخه واحفظه في مكان آمن (ملاحظة، إيميل لنفسك، أي حاجة). لو البيانات اتمسحت أو فتحت التطبيق من جهاز تاني، ترجّع كل حاجة بالكود ده.</p>
            {!showBackup
                ? <button type="button" className="mj-cta mj-cta-wide" onClick={() => setShowBackup(true)}>اعمل نسخة احتياطية</button>
                : <>
                    <textarea className="mj-input mj-code" readOnly rows={6} value={backupText} dir="ltr" aria-label="كود النسخة الاحتياطية" />
                    <div className="mj-add-actions">
                        <CopyButton text={backupText} label="انسخ الكود" />
                        <button type="button" className="mj-ghost" onClick={() => setShowBackup(false)}>اقفل</button>
                    </div>
                    <p className="mj-hint">{kilobytes(new TextEncoder().encode(backupText).length)} من النص. الكود بيشيل كل السنوات اللي في التطبيق.</p>
                </>}
        </section>

        <section className="mj-card">
            <h2 className="mj-h3">استرجاع من كود</h2>
            <p className="mj-hint">الصق الكود اللي حفظته. الاسترجاع بيمسح اللي موجود دلوقتي ويحط مكانه اللي في الكود.</p>
            <textarea
                className="mj-input mj-code"
                rows={4}
                value={code}
                dir="ltr"
                placeholder='{"app":"mood-journal", ...}'
                aria-label="كود الاسترجاع"
                onChange={(event) => { setCode(event.target.value); setRestoreStep('idle'); }}
            />
            {restoreStep === 'idle' && <button type="button" className="mj-cta mj-cta-wide" disabled={!code.trim()} onClick={() => setRestoreStep('ask')}>استرجع</button>}
            {restoreStep === 'ask' && <div className="mj-confirm">
                <p>متأكد؟ اللي موجود دلوقتي هيتشال.</p>
                <div className="mj-add-actions">
                    <button type="button" className="mj-danger" onClick={tryRestore}>أيوه، استرجع</button>
                    <button type="button" className="mj-ghost" onClick={() => setRestoreStep('idle')}>إلغاء</button>
                </div>
            </div>}
            {restoreStep === 'done' && <p className="mj-done"><Icon name="check" size={16} /> {restoreMessage}</p>}
            {restoreStep === 'error' && <p className="mj-error"><Icon name="bad" size={16} /> {restoreMessage}</p>}
        </section>

        <section className="mj-card">
            <h2 className="mj-h3">اللي متسجل</h2>
            <div className="mj-stats mj-stats-two">
                <div className="mj-stat"><span className="mj-stat-value">{d(daysLogged(year))}</span><span className="mj-stat-label">يوم فيه إدخال في {d(year)}</span></div>
                <div className="mj-stat"><span className="mj-stat-value">{d(totalDays)}</span><span className="mj-stat-label">يوم في كل السنوات ({YEARS.map((item) => d(item)).join(' و')})</span></div>
            </div>
        </section>

        <section className="mj-card">
            <h2 className="mj-h3">عن التطبيق</h2>
            <p>سجل المشاعر — نسخة ١٫٢. مكان تدوّن فيه اللي زعّلك واللي فرّحك، بدل ما تسيب نفسك لعواطفك.</p>
            <p className="mj-hint">المرفقات (صور وصوت وفيديو) مش بتتحفظ ومابتخرجش من الجلسة اللي إنت فاتحها، لأن مساحة التخزين ٦٤ ك.ب بس. اللي بيتحفظ هو المزاج والكلام المكتوب ولينكات الصور وقايمة الناس.</p>
            <p className="mj-hint">حاجات مقصود إنها ديمو في النسخة دي: اقتراح النهاردة في «بطاريتي»، وزرار إرسال الملخص الأسبوعي في «تحليل». مفيش أي حاجة بتتبعت لأي حد.</p>
        </section>

        <section className="mj-card">
            <h2 className="mj-h3">مسح البيانات</h2>
            <p className="mj-hint">ده بيمسح كل الإدخالات وقايمة الناس. مش ممكن نرجّعها تاني إلا من نسخة احتياطية.</p>
            {step === 'idle' && <button type="button" className="mj-danger" onClick={() => setStep('ask')}>امسح كل البيانات</button>}
            {step === 'ask' && <div className="mj-confirm">
                <p>متأكد؟ كل حاجة هتتمسح.</p>
                <div className="mj-add-actions">
                    <button type="button" className="mj-danger" onClick={() => { clearAll(); setStep('done'); }}>أيوه، امسح</button>
                    <button type="button" className="mj-ghost" onClick={() => setStep('idle')}>إلغاء</button>
                </div>
            </div>}
            {step === 'done' && <p className="mj-done">اتمسحت. التطبيق رجع فاضي زي أول مرة.</p>}
        </section>
    </div>;
}
