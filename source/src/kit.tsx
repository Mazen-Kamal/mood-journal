// Local stand-in for the viewer components the app was written against.
// Same markup, same class names, same props — but the storage is the browser's
// own localStorage instead of a host bridge, so a plain web page keeps the data.
import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';

/* ------------------------------------------------------------------ storage */

export type LocalStateStatus = { ready: boolean; status: string; message: string };

function readStored<T>(key: string): { found: boolean; value: T | undefined; status: string } {
    try {
        const raw = window.localStorage.getItem(key);
        if (raw === null) return { found: false, value: undefined, status: 'ready' };
        return { found: true, value: JSON.parse(raw) as T, status: 'saved' };
    } catch {
        // A value we cannot parse is treated as absent; the next write replaces it.
        return { found: false, value: undefined, status: 'ready' };
    }
}

/** True when this page may keep data on the device after it closes. */
export function canStoreOnDevice(): boolean {
    try {
        const probe = '__mj_probe__';
        window.localStorage.setItem(probe, '1');
        window.localStorage.removeItem(probe);
        return true;
    } catch {
        return false;
    }
}

export function useLocalState<T>(key: string, initial: T) {
    const [value, setValue] = useState<T>(() => {
        const read = readStored<T>(key);
        return read.found ? (read.value as T) : initial;
    });
    const [state, setState] = useState<LocalStateStatus>(() => ({
        ready: true,
        status: readStored<T>(key).status,
        message: '',
    }));
    const latest = useRef(value);
    latest.current = value;

    const set = useCallback((next: T | ((previous: T) => T)) => {
        const computed = typeof next === 'function' ? (next as (previous: T) => T)(latest.current) : next;
        latest.current = computed;
        try {
            window.localStorage.setItem(key, JSON.stringify(computed));
            setState({ ready: true, status: 'saved', message: '' });
        } catch (error) {
            const name = (error as { name?: string } | null)?.name || '';
            const quota = name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED';
            setState({ ready: true, status: quota ? 'quota' : 'error', message: String(error) });
        }
        setValue(computed);
    }, [key]);

    return [value, set, state] as [T, (next: T | ((previous: T) => T)) => void, LocalStateStatus];
}

/* ------------------------------------------------------------------- router */

type RouterValue = { path: string; navigate: (to: string) => void };

const RouterContext = createContext<RouterValue>({ path: '/', navigate: () => {} });

function readPath(): string {
    const hash = window.location.hash.replace(/^#/, '');
    return hash.startsWith('/') ? hash : '/';
}

export function FileRouter({ children }: { children: React.ReactNode }) {
    const [path, setPath] = useState<string>(readPath);

    useEffect(() => {
        const onChange = () => setPath(readPath());
        window.addEventListener('hashchange', onChange);
        if (!window.location.hash) window.history.replaceState(null, '', '#/');
        return () => window.removeEventListener('hashchange', onChange);
    }, []);

    const navigate = useCallback((to: string) => {
        if (readPath() === to) return;
        window.location.hash = `#${to}`;
    }, []);

    const value = useMemo<RouterValue>(() => ({ path, navigate }), [path, navigate]);
    return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>;
}

function useRouter(): RouterValue {
    return useContext(RouterContext);
}

type LinkProps = {
    to: string;
    end?: boolean;
    className?: string;
    children?: React.ReactNode;
} & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'className' | 'children'>;

export function Link({ to, end, className, children, onClick, ...rest }: LinkProps) {
    const { navigate } = useRouter();
    return <a
        {...rest}
        href={`#${to}`}
        className={className}
        onClick={(event) => {
            onClick?.(event);
            if (event.defaultPrevented) return;
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
            event.preventDefault();
            navigate(to);
        }}
    >{children}</a>;
}

export function NavLink({ to, end, className, children, onClick, ...rest }: LinkProps) {
    const { path } = useRouter();
    const active = end ? path === to : path === to || path.startsWith(`${to}/`);
    return <Link
        {...rest}
        to={to}
        end={end}
        className={active ? `${className ? `${className} ` : ''}active` : className}
        aria-current={active ? 'page' : undefined}
        onClick={onClick}
    >{children}</Link>;
}

export function Route(_props: { path: string; element: React.ReactNode }) {
    return null;
}

export function Routes({ children }: { children: React.ReactNode }) {
    const { path } = useRouter();
    const routes = React.Children.toArray(children) as React.ReactElement<{ path: string; element: React.ReactNode }>[];
    const match = routes.find((route) => {
        const target = route.props.path;
        if (target === '/') return path === '/' || path === '';
        return path === target || path.startsWith(`${target}/`);
    });
    return <>{match ? match.props.element : null}</>;
}

/* --------------------------------------------------------------------- card */

export function FileCard({ lang, dir, width, children }: {
    lang?: string;
    dir?: 'rtl' | 'ltr';
    width?: string;
    children?: React.ReactNode;
}) {
    return <main dir={dir} lang={lang} className="file-card" data-width={width || 'fluid'}>{children}</main>;
}

/* ------------------------------------------------------------------- drawer */

export function Drawer({ name, detail, onClose, children }: {
    name: string;
    detail?: string;
    onClose: () => void;
    children?: React.ReactNode;
}) {
    const ref = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        const dialog = ref.current;
        if (!dialog) return;
        if (!dialog.open) dialog.showModal();
        return () => {
            if (dialog.open) dialog.close();
        };
    }, []);

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if (event.key !== 'Escape') return;
            event.preventDefault();
            onClose();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose]);

    return <dialog
        ref={ref}
        className="file-drawer"
        onCancel={(event) => {
            event.preventDefault();
            onClose();
        }}
        onClick={(event) => {
            if (event.target === ref.current) onClose();
        }}
    >
        <div className="file-drawer-header">
            <button type="button" className="file-button file-close" onClick={onClose} aria-label="اقفل">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true" focusable="false">
                    <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />
                </svg>
            </button>
        </div>
        <hgroup className="file-drawer-title">
            <h2 className="file-group-heading">{name}</h2>
            {detail ? <p className="file-secondary">{detail}</p> : null}
        </hgroup>
        <div className="file-drawer-body">{children}</div>
    </dialog>;
}

/* -------------------------------------------------------------------- chart */

export type ChartPoint = { x: number; label: string; value: number; valueLabel?: string };

export function LineChart({ label, summary, data, range, xName }: {
    label: string;
    summary?: string;
    data: ChartPoint[];
    range?: [number, number];
    xName?: string;
}) {
    const [low, high] = range || [0, 100];
    const width = 640;
    const height = 190;
    const padTop = 10;
    const padBottom = 10;
    const span = Math.max(high - low, 1);

    const xs = data.map((point) => point.x);
    const firstX = Math.min(...xs);
    const lastX = Math.max(...xs);
    const across = Math.max(lastX - firstX, 1);

    const px = (x: number) => (data.length === 1 ? width / 2 : ((x - firstX) / across) * width);
    const py = (value: number) => padTop + (1 - (Math.min(Math.max(value, low), high) - low) / span) * (height - padTop - padBottom);

    const points = data.map((point) => ({ ...point, cx: px(point.x), cy: py(point.value) }));
    const line = points.map((point, index) => `${index === 0 ? 'M' : 'L'}${point.cx.toFixed(1)} ${point.cy.toFixed(1)}`).join(' ');
    const area = points.length > 1
        ? `${line} L${points[points.length - 1].cx.toFixed(1)} ${height - padBottom} L${points[0].cx.toFixed(1)} ${height - padBottom} Z`
        : '';
    const gridValues = [high, low + span / 2, low];
    const first = data[0];
    const last = data[data.length - 1];

    return <div className="file-chart">
        <div className="file-chart-head">
            <span>{label}</span>
            {summary ? <span>{summary}</span> : null}
        </div>
        <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${label}${summary ? ` — ${summary}` : ''}`} preserveAspectRatio="none">
            {gridValues.map((value) => <line
                key={value}
                x1="0"
                x2={width}
                y1={py(value).toFixed(1)}
                y2={py(value).toFixed(1)}
                stroke="currentColor"
                strokeOpacity="0.12"
                strokeWidth="1"
                vectorEffect="non-scaling-stroke"
            />)}
            {area ? <path d={area} fill="currentColor" fillOpacity="0.07" /> : null}
            {points.length > 1
                ? <path d={line} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                : null}
            {points.map((point) => <circle
                key={`${point.x}-${point.value}`}
                cx={point.cx.toFixed(1)}
                cy={point.cy.toFixed(1)}
                r="3.5"
                fill="currentColor"
            />)}
        </svg>
        <div className="file-chart-axis">
            <span>{first ? first.label : ''}</span>
            <span>{xName || ''}</span>
            <span>{last ? last.label : ''}</span>
        </div>
        <p className="file-chart-readout">
            {last
                ? <>{last.label}: <span className="file-chart-readout-point">{last.valueLabel || last.value}</span></>
                : 'مفيش نقط'}
        </p>
    </div>;
}

/* --------------------------------------------------------------- copy button */

export function CopyButton({ text, label }: { text: string; label: string }) {
    const [done, setDone] = useState(false);

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(text);
        } catch {
            const area = document.createElement('textarea');
            area.value = text;
            area.setAttribute('readonly', '');
            area.style.position = 'fixed';
            area.style.opacity = '0';
            document.body.appendChild(area);
            area.select();
            document.execCommand('copy');
            area.remove();
        }
        setDone(true);
        window.setTimeout(() => setDone(false), 2000);
    };

    return <button type="button" className="file-button is-compact" onClick={copy}>
        <span className="file-button-slot">
            <span className="file-button-face">
                {done
                    ? <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M5 12.5l4.4 4.4L19 7" /></svg>
                    : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><rect x="8" y="8" width="12" height="12" rx="2.5" /><path d="M16 5.5A2.5 2.5 0 0 0 13.5 4h-7A2.5 2.5 0 0 0 4 6.5v7A2.5 2.5 0 0 0 5.5 16" /></svg>}
                <span className="file-button-label">{done ? 'اتنسخ' : label}</span>
            </span>
        </span>
        <span className="file-visually-hidden">{done ? 'اتنسخ الكود' : label}</span>
    </button>;
}
