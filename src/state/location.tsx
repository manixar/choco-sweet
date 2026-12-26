import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { useCart } from './cart';
import type { PickedLocation } from '../lib/geo';
import { LocationModal } from '../components/location/LocationModal';

interface LocationValue {
    location: PickedLocation | null;
    /** اگر آدرس داریم همین الان اجرا کن؛ اگر نه، اول نقشه را نشان بده */
    ensure: (then: () => void) => void;
    /** دکمهٔ «تغییر آدرس» */
    change: () => void;
}

const Ctx = createContext<LocationValue | null>(null);

export function LocationProvider({ children }: { children: ReactNode }) {
    // جای تحویل در سبد نگه‌داری می‌شود، چون هزینهٔ ارسال از روی آن حساب می‌شود
    const { method, setMethod, location, setLocation } = useCart();
    const [open, setOpen] = useState(false);
    const waiting = useRef<(() => void)[]>([]); // خریدهایی که منتظر آدرس‌اند

    const ensure = useCallback(
        (then: () => void) => {
            if (location || method === 'pickup') return then();
            waiting.current.push(then);
            setOpen(true);
        },
        [location, method],
    );

    const finish = (run: boolean) => {
        const queue = waiting.current;
        waiting.current = [];
        setOpen(false);
        if (run) queue.forEach((f) => f());
    };

    const confirm = (loc: PickedLocation) => {
        setLocation(loc);
        setMethod('courier');
        finish(true);
    };

    const pickup = () => {
        setMethod('pickup');
        finish(true);
    };

    const change = useCallback(() => setOpen(true), []);

    return (
        <Ctx.Provider value={{ location, ensure, change }}>
            {children}
            {open && <LocationModal initial={location} onConfirm={confirm} onPickup={pickup} onClose={() => finish(false)} />}
        </Ctx.Provider>
    );
}

export function useDeliveryLocation() {
    const ctx = useContext(Ctx);
    if (!ctx) throw new Error('useDeliveryLocation must be used inside <LocationProvider>');
    return ctx;
}

/** همان add سبد، ولی اول آدرس را مطمئن می‌شود */
export function useBuy() {
    const { add } = useCart();
    const { ensure } = useDeliveryLocation();
    return useCallback((slug: string) => ensure(() => add(slug)), [add, ensure]);
}