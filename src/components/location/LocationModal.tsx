import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { TEHRAN, TEHRAN_BOUNDS, reverseGeocode, searchPlaces, type Place, type PickedLocation } from '../../lib/geo';
import s from './LocationModal.module.css';

interface Props {
    initial: PickedLocation | null;
    onConfirm: (loc: PickedLocation) => void;
    onPickup: () => void;
    onClose: () => void;
}

export function LocationModal({ initial, onConfirm, onPickup, onClose }: Props) {
    const box = useRef<HTMLDivElement>(null);
    const map = useRef<L.Map | null>(null);
    const [center, setCenter] = useState(initial ?? TEHRAN);
    const [address, setAddress] = useState(initial?.address ?? '');
    const [moving, setMoving] = useState(false);
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<Place[]>([]);
    const [error, setError] = useState('');

    // الف) ساخت نقشه، فقط یک بار
    useEffect(() => {
        const m = L.map(box.current!, {
            center: [center.lat, center.lng],
            zoom: initial ? 17 : 12,
            minZoom: 11,
            zoomControl: false,
            maxBounds: TEHRAN_BOUNDS,
            maxBoundsViscosity: 1, // لبهٔ محدوده سفت باشد؛ نقشه برنگردد و نپرد
            inertia: false, // بعد از رها کردن، نقشه سُر نخورد و سوزن همان‌جا بماند
        });
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
            attribution: '© OpenStreetMap',
        }).addTo(m);
        L.control.zoom({ position: 'topleft' }).addTo(m);

        m.on('movestart', () => setMoving(true));
        // کلیک یا تپ روی هر نقطه، همان نقطه را زیر سوزن می‌آورد
        m.on('click', (e) => m.panTo(e.latlng));
        m.on('moveend', () => {
            const c = m.getCenter();
            setCenter({ lat: c.lat, lng: c.lng });
            setMoving(false);
        });

        setTimeout(() => m.invalidateSize(), 200); // بعد از باز شدن پنجره اندازه را دوباره بخوان
        map.current = m;
        return () => {
            m.remove();
            map.current = null;
        };
    }, []);

    // ب) نقشه که ایستاد، اسم آنجا را پیدا کن
    useEffect(() => {
        if (moving) return;
        const ac = new AbortController();
        const t = setTimeout(() => {
            reverseGeocode(center.lat, center.lng, ac.signal).then(setAddress).catch(() => {});
        }, 400);
        return () => {
            clearTimeout(t);
            ac.abort();
        };
    }, [center, moving]);

    // ج) جستجو با کمی صبر بعد از تایپ (debounce)
    useEffect(() => {
        if (query.trim().length < 2) {
            setResults([]);
            return;
        }
        const ac = new AbortController();
        const t = setTimeout(() => {
            searchPlaces(query, ac.signal).then(setResults).catch(() => {});
        }, 500);
        return () => {
            clearTimeout(t);
            ac.abort();
        };
    }, [query]);

    // د) Esc پنجره را ببندد و صفحهٔ پشتش اسکرول نخورد
    const closeRef = useRef(onClose);
    closeRef.current = onClose;
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeRef.current();
        document.addEventListener('keydown', onKey);
        document.body.style.overflow = 'hidden';
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = '';
        };
    }, []);

    const goTo = (p: Place) => {
        map.current?.flyTo([p.lat, p.lng], 17);
        setResults([]);
        setQuery('');
    };

    const locateMe = () => {
        if (!navigator.geolocation) return setError('مرورگرت موقعیت‌یابی نداره');
        setError('');
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                const here = L.latLng(pos.coords.latitude, pos.coords.longitude);
                if (!L.latLngBounds(TEHRAN_BOUNDS).contains(here)) {
                    setError('موقعیتت بیرون از محدودهٔ ارسال تهرانه؛ روی نقشه پیداش کن');
                    return;
                }
                map.current?.flyTo(here, 17);
            },
            () => setError('اجازهٔ موقعیت داده نشد؛ روی نقشه پیداش کن'),
            { enableHighAccuracy: true, timeout: 10_000 },
        );
    };

    return (
        <div className={s.backdrop} onClick={onClose}>
            <div className={s.dialog} role="dialog" aria-modal="true" aria-labelledby="loc-title" onClick={(e) => e.stopPropagation()}>
                <aside className={s.side}>
                    <header className={s.head}>
                        <h2 id="loc-title">آدرس تحویل</h2>
                        <button type="button" className={s.close} onClick={onClose} aria-label="بستن">×</button>
                    </header>

                    <div className={s.search}>
                        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="جستجوی خیابان یا محله" />
                        {results.length > 0 && (
                            <ul className={s.results}>
                                {results.map((r) => (
                                    <li key={`${r.lat},${r.lng}`}>
                                        <button type="button" onClick={() => goTo(r)}>{r.name}</button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>

                    <div className={s.spot}>
                        <span className={s.spotIcon}>📍</span>
                        <div>
                            <b>{moving ? 'در حال جابه‌جایی…' : address || 'موقعیت را روی نقشه مشخص کنید'}</b>
                            <small>نقشه رو بکش تا سوزن روی در خونه‌ت باشه</small>
                        </div>
                    </div>
                    {error && <p className={s.error}>{error}</p>}

                    <div className={s.actions}>
                        <button type="button" className={s.confirm} disabled={moving || !address}
                                onClick={() => onConfirm({ ...center, address })}>
                            تأیید و ادامه
                        </button>
                        <button type="button" className={s.pickup} onClick={onPickup}>
                            حضوری از شعبه تحویل می‌گیرم
                        </button>
                    </div>
                </aside>

                <div className={s.mapWrap}>
                    <div ref={box} className={s.map} />
                    <svg className={`${s.pin} ${moving ? s.lifted : ''}`} viewBox="0 0 40 52" aria-hidden>
                        <path d="M20 0C9 0 0 9 0 20c0 15 20 32 20 32s20-17 20-32C40 9 31 0 20 0z" fill="#a3243b" />
                        <circle cx="20" cy="20" r="7" fill="#fff8ee" />
                    </svg>
                    <button type="button" className={s.locate} onClick={locateMe} aria-label="موقعیت من">
                        <svg viewBox="0 0 24 24" width="22" fill="none" stroke="#3b1f1a" strokeWidth="2">
                            <circle cx="12" cy="12" r="7" /><circle cx="12" cy="12" r="2" />
                            <path d="M12 1v4M12 19v4M1 12h4M19 12h4" />
                        </svg>
                    </button>
                </div>
            </div>
        </div>
    );
}