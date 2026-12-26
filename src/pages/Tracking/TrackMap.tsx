import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { asset } from '../../lib/format';
import type { OrderStatus } from '../../data/order';
import { fetchRoute, type Spot } from '../../services/orders';
import s from './TrackMap.module.css';

const pin = (icon: string, active: boolean) =>
  L.divIcon({ className: '', iconSize: [44, 44], iconAnchor: [22, 22], html: `<span class="${s.pin} ${active ? s.active : ''}"><img src="${asset(icon)}" alt="" width="20" height="20" /></span>` });

/** The workshop, the customer's door and the way between them. It shows the stage of the order, not a live courier. */
export default function TrackMap({ track, shop, spot, status }: { track: string; shop: Spot; spot: Spot | null; status?: OrderStatus }) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const [route, setRoute] = useState<Spot[]>([]);
  const onWay = status === 'out_for_delivery';
  const there = status === 'delivered';
  const [a, b] = [shop.join(), spot?.join()];

  useEffect(() => {
    const m = L.map(box.current!, { zoomControl: false, scrollWheelZoom: false });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(m);
    L.control.zoom({ position: 'topleft' }).addTo(m);
    if (spot) m.fitBounds(L.latLngBounds([shop, spot]), { padding: [48, 48], maxZoom: 16 });
    else m.setView(shop, 16);
    map.current = m;
    const size = new ResizeObserver(() => m.invalidateSize());
    size.observe(box.current!);
    return () => {
      size.disconnect();
      m.remove();
      map.current = null;
    };
  }, [a, b]);

  // the way by street comes later (or never: then the line is straight)
  useEffect(() => {
    if (!spot) return;
    let alive = true;
    fetchRoute(track).then((r) => alive && setRoute(r)).catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [track, b]);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const group = L.layerGroup().addTo(m);
    if (spot) {
      const line: Spot[] = [shop, ...route, spot];
      L.polyline(line, { className: onWay ? s.moving : s.way, color: onWay || there ? '#a3243b' : '#7a5a50', weight: onWay ? 5 : 4, opacity: onWay || there ? 0.9 : 0.55, dashArray: there ? undefined : '10 10', interactive: false }).addTo(group);
      if (route.length) m.fitBounds(L.latLngBounds(line), { padding: [48, 48], maxZoom: 16 });
      L.marker(spot, { icon: pin('icons/house.svg', there), title: 'مقصد' }).addTo(group);
    }
    L.marker(shop, { icon: pin('icons/croissant.svg', !onWay && !there), title: 'کارگاه چوکوبار' }).addTo(group);
    return () => {
      group.remove();
    };
  }, [a, b, route, onWay, there]);

  return <div ref={box} className={s.map} role="img" aria-label="نقشهٔ کارگاه تا مقصد" />;
}
