export interface PickedLocation {
    lat: number;
    lng: number;
    address: string;
}

export interface Place {
    name: string;
    lat: number;
    lng: number;
}

//اول از میدان انقلاب شروع بشه
export const  TEHRAN = {lat:35.7006, lng : 51.391 };

/** محدودهٔ ارسال: تهران بزرگ (جنوب‌غرب، شمال‌شرق) */
export const TEHRAN_BOUNDS: [[number, number], [number, number]] = [[35.4, 50.85], [36.0, 51.9]];

//فقط داخل تهران جستجو کن : شرق غرب شمال جنوب
const TEHRAN_BOX = '51.09,35.84,51.62,35.56';
const API = 'https://nominatim.openstreetmap.org';

//prefered location
export async function searchPlaces(q: string, signal?: AbortSignal): Promise<Place[]> {
    const url =
        `${API}/search?format=jsonv2&accept-language=fa&countrycodes=ir` +
        `&viewbox=${TEHRAN_BOX}&bounded=1&limit=6&q=${encodeURIComponent(q)}`;
    const res = await fetch (url, {signal});
    if (!res.ok) return [];
    const data: { display_name: string; lat: string; lon: string }[] = await res.json();
    return data.map((d) => ({
        name: d.display_name.split(/[,،]\s*/).slice(0, 3).join('، '),
        lat: Number(d.lat),
        lng: Number(d.lon),
    }));
}


//mokhtasate location
export async function reverseGeocode (lat:number, lng: number, signal?: AbortSignal): Promise<string> {
    const url = `${API}/reverse?format=jsonv2&accept-language=fa&zoom=18&lat=${lat}&lon=${lng}`;
    const res = await fetch(url, { signal });
    if (!res.ok) return '';
    const d = await res.json();
    const a = d.address ?? {};
    const parts = [a.suburb ?? a.neighbourhood ?? a.quarter, a.road].filter(Boolean);
    return parts.length ? parts.join('، ') : (d.display_name ?? '');
}


//Geocoding یعنی از «اسم» به «مختصات» رسیدن. این کار جستجوئه.
//Reverse geocoding برعکسشه: از «مختصات» به «اسم» می‌رسیم. با این، اسم جای زیر سوزن رو پیدا می‌کنیم.
//signal: وقتی کاربر تند‌تند تایپ می‌کنه، درخواست‌های قبلی رو کنسل می‌کنیم که جواب قدیمی روی جواب جدید ننشینه.