import { PageShell } from '../../components/layout/PageShell';
import { Icon } from '../../components/ui/Icon';
import { Action, PageIntro, ui } from '../../components/ui/ui';
import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { getLastOrder, persianStamp, STATUS_FA, type Order, type OrderStatus } from '../../data/order';
import { hasApi } from '../../services/api';
import { fetchOrder, fetchOrders, fetchTracked, type Tracked } from '../../services/orders';
import { BUSINESS } from '../../data/business';
import TrackMap from './TrackMap';
import { useAuth } from '../../state/auth';
import { faNumber } from '../../lib/format';
import { asset } from '../../lib/format';
import l from '../../styles/checkout-layout.module.css';
import s from './Tracking.module.css';
import { TEXTS, fill } from '../../data/texts';

type MilestoneState = 'done' | 'current' | 'pending';

/** Which step is happening now; demo orders sit on «baking». */
const STEP: Record<OrderStatus, number> = {
  awaiting_payment: 0,
  paid: 1,
  baking: 1,
  ready_for_pickup: 2,
  out_for_delivery: 2,
  delivered: 4,
  cancelled: -1,
};

const milestones = (o: Order): { title: string; time: string; state: MilestoneState; icon: string }[] => {
  const now = o.status ? STEP[o.status] : 1;
  const state = (i: number): MilestoneState => (now === -1 ? 'pending' : i < now ? 'done' : i === now ? 'current' : 'pending');
  const pickup = o.pickup || o.status === 'ready_for_pickup';
  /** when a stage was really reached, else what to expect */
  const at = (i: number, later: string) => {
    const e = o.events?.filter((x) => STEP[x.status] === i || (i === 3 && x.status === 'delivered')).pop();
    return e?.at && i <= now ? persianStamp(new Date(e.at)) : later;
  };
  return [
    { title: TEXTS.track_step_1, time: o.status === 'awaiting_payment' ? STATUS_FA.awaiting_payment : o.paidAt, state: state(0), icon: 'icons/check-16-dark.svg' },
    { title: TEXTS.track_step_2, time: at(1, TEXTS.track_step_2_note), state: state(1), icon: 'icons/croissant.svg' },
    { title: pickup ? TEXTS.track_step_3_pickup : TEXTS.track_step_3, time: at(2, TEXTS.track_step_3_note), state: state(2), icon: 'icons/truck-16-accent.svg' },
    { title: pickup ? TEXTS.track_step_4_pickup : TEXTS.track_step_4, time: at(3, TEXTS.track_step_4_note), state: state(3), icon: 'icons/package-check.svg' },
  ];
};

export default function Tracking() {
  const [o, setOrder] = useState<Order>(getLastOrder);
  const [params] = useSearchParams();
  const { session } = useAuth();
  const token = session?.token;
  const { number: linkNumber, code } = useParams();
  /* Which order: the one in the address (?order=CH-1001), else the last one bought on this device.
     Orders without a status were made in demo mode and do not exist on the server. */
  const wanted = params.get('order') ?? (o.sample || !o.status ? '' : o.number);
  const [error, setError] = useState('');
  /* The link of the SMS (/t/CH-1001/…) needs no login; the last order of this device has the same link. */
  const link = code ? `${linkNumber}/${code}` : !token && !params.get('order') ? o.track : undefined;
  const [place, setPlace] = useState<(Omit<Tracked, 'order'> & { track: string }) | null>(null);

  // by link: the whole page. Otherwise only the map; the rest comes from the customer's own order below
  const track = link ?? (o.sample ? undefined : o.track);
  useEffect(() => {
    if (!hasApi || !track) return;
    let alive = true;
    const refresh = async () => {
      try {
        const { order, ...rest } = await fetchTracked(track);
        if (!alive) return;
        setPlace((was) => (was?.track === track && was.shop.join() === rest.shop.join() ? was : { ...rest, track }));
        if (!link) return;
        setOrder((was) => (was.number === order.number && was.total ? { ...order, total: was.total, address: was.address, recipient: was.recipient, deliveryWindow: was.deliveryWindow } : order));
        setError('');
      } catch (e) {
        if (alive && link) setError(e instanceof Error ? e.message : TEXTS.track_error);
      }
    };
    void refresh();
    const timer = link ? window.setInterval(refresh, 30_000) : 0;
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, [track, link]);

  // real mode: ask the server for the latest status, and again every half minute while the page is open
  useEffect(() => {
    if (link || !hasApi || !token || token.startsWith('demo-')) return;
    let alive = true;
    const refresh = async () => {
      try {
        const fresh = wanted ? await fetchOrder(wanted, token, getLastOrder()) : (await fetchOrders(token))[0];
        if (!alive) return;
        if (fresh) setOrder(fresh);
        setError('');
      } catch (e) {
        if (alive) setError(e instanceof Error ? e.message : TEXTS.track_error);
      }
    };
    void refresh();
    const timer = window.setInterval(refresh, 30_000);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, [wanted, token, link]);

  // a link nobody made (or a dead one): never somebody else's order or the sample
  if (code && o.number !== linkNumber)
    return (
      <PageShell>
        <div className={l.intro}>
          <PageIntro eyebrow={fill(TEXTS.track_eyebrow, { شماره: linkNumber ?? '' })} title={error || TEXTS.acc_orders_loading} copy="" />
        </div>
      </PageShell>
    );

  const MILESTONES = milestones(o);
  const statusLine = error
    ? fill(TEXTS.track_stale, { خطا: error })
    : o.sample
    ? 'این یک سفارش نمونه است'
    : o.status === 'cancelled'
      ? TEXTS.track_cancelled
      : o.status
        ? fill(TEXTS.track_status, { وضعیت: STATUS_FA[o.status] })
        : 'سفارش شما ثبت شد و در صف پخت است';
  return (
    <PageShell>
      <div className={l.grid}>
        <div className={l.intro} style={{ gridRow: 1 }}>
          <PageIntro
            eyebrow={o.sample ? `نمونه سفارش • ${o.number}` : fill(TEXTS.track_eyebrow, { شماره: o.number })}
            title={TEXTS.track_title}
            copy={TEXTS.track_copy}
          />
        </div>
        <div className={s.arrival}>
          <Icon src="icons/clock.svg" size={30} />
          <div className={s.arrivalInfo}>
            <p className={s.arrivalLabel}>{TEXTS.track_window}</p>
            <p className={s.arrivalTime}>{o.deliveryWindow || '—'}</p>
          </div>
        </div>
        <div className={`${l.fullRow} ${s.banner}`} role="status">
          <p className={s.status}>
            <Icon src="icons/live-dot.svg" size={6} className={s.live} />
            {statusLine}
          </p>
          <p className={s.disclaimer}>{o.sample ? TEXTS.track_none : TEXTS.track_sms}</p>
        </div>
      </div>

      <div className={s.columns}>
        {/* Order timeline (right) */}
        <section className={ui.card} aria-labelledby="timeline-title">
          <ol className={s.timeline}>
            <li>
              <h2 id="timeline-title" className={s.timelineTitle}>
                {TEXTS.track_path}
              </h2>
            </li>
            {MILESTONES.map((m, i) => (
              <li key={m.title} className={s.milestone}>
                <div className={s.marker}>
                  <span
                    className={`${s.ring} ${m.state === 'done' ? s.ringDone : m.state === 'current' ? s.ringCurrent : ''}`}
                  >
                    <Icon src={m.icon} size={16} />
                  </span>
                  {i < MILESTONES.length - 1 && (
                    <span className={`${s.connector} ${m.state === 'done' ? s.connectorDone : ''}`} />
                  )}
                </div>
                <div className={s.milestoneText}>
                  <p
                    className={`${s.milestoneTitle} ${
                      m.state === 'current' ? s.titleCurrent : m.state === 'pending' ? s.titlePending : ''
                    }`}
                  >
                    {m.title}
                  </p>
                  <p className={s.milestoneTime}>{m.time}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* Route + support (middle) */}
        <div className={s.middle}>
          {place && place.track === track ? (
            <section className={`${ui.card} ${s.mapCard}`} aria-label={TEXTS.track_map}>
              <h2>{o.pickup ? TEXTS.track_step_3_pickup : TEXTS.track_map}</h2>
              <TrackMap track={place.track} shop={place.shop} spot={place.spot} status={o.status} />
              {o.pickup ? (
                <a href={`https://www.google.com/maps/dir/?api=1&destination=${place.shop.join()}`} target="_blank" rel="noreferrer">{TEXTS.track_directions}</a>
              ) : (
                <p>{TEXTS.track_live_note}</p>
              )}
            </section>
          ) : (
          <section className={`${ui.card} ${s.route}`} aria-label="مسیر ارسال">
            <img src={asset('decor/route-contour-4.svg')} alt="" className={`${s.routeLayer} ${s.c1}`} />
            <img src={asset('decor/route-contour-3.svg')} alt="" className={`${s.routeLayer} ${s.c2}`} />
            <img src={asset('decor/route-contour-2.svg')} alt="" className={`${s.routeLayer} ${s.c3}`} />
            <img src={asset('decor/route-contour-1.svg')} alt="" className={`${s.routeLayer} ${s.c4}`} />
            <h2 className={s.routeTitle}>{TEXTS.track_map}</h2>
            <img src={asset('decor/route-planned.png')} alt="" width={300} height={147} className={s.planned} />
            <img src={asset('decor/route-completed.svg')} alt="" className={s.completed} />
            <span className={`${s.pin} ${s.bakery}`} title="کارگاه چوکوبار">
              <Icon src="icons/croissant.svg" size={22} />
            </span>
            <span className={`${s.pin} ${s.courier}`} title="پیک">
              <Icon src="icons/truck-courier.svg" size={23} />
            </span>
            <span className={`${s.pin} ${s.home}`} title="مقصد">
              <Icon src="icons/house.svg" size={18} />
            </span>
            <p className={s.routeNote}>{TEXTS.track_map_note}</p>
          </section>
          )}

          <section className={`${ui.card} ${s.support}`}>
            <p className={s.supportTitle}>{TEXTS.track_support}</p>
            <Action icon="icons/message-circle.svg" variant="secondary" block to={BUSINESS.supportMobile || BUSINESS.phone ? undefined : '/contact'} onClick={() => { const n = BUSINESS.supportMobile || BUSINESS.phone; if (n) window.location.href = `tel:${n}`; }}>
              {TEXTS.track_support_button}
            </Action>
          </section>
        </div>

        {/* Shipment details (left) */}
        <section className={`${ui.card} ${s.details}`} aria-label={TEXTS.track_parcel}>
          <div className={s.detailsHead}>
            <h2 className={s.detailsTitle}>{TEXTS.track_parcel}</h2>
            <p className={s.detailsNumber} dir="ltr">
              {o.number}
            </p>
          </div>
          <div className={s.thumbs}>
            {o.items.slice(0, 3).map((it) => (
              <img key={it.name} src={asset(it.image)} alt={it.name} className={s.thumb} />
            ))}
          </div>
          <div className={`${s.stack} ${s.contents}`}>
            <p className={s.strong}>{o.items.map((it) => `${faNumber(it.qty)} ${it.name}`).join(' + ')}</p>
            <p className={s.small}>{fill(TEXTS.track_box, { تعداد: faNumber(o.count) })}</p>
          </div>
          {o.status === 'delivered' && (
            <div className={s.ask}>
              <p className={s.strong}>{TEXTS.fb_ask}</p>
              {[...new Map(o.items.filter((it) => it.slug).map((it) => [it.slug, it])).values()].map((it) => (
                <Link key={it.slug} to={`/product/${it.slug}#reviews`}>★ {it.name}</Link>
              ))}
            </div>
          )}
          <div className={ui.divider} />
          <div className={`${s.stack} ${s.recipient}`}>
            <p className={s.strong}>{fill(TEXTS.track_recipient, { نام: o.recipient })}</p>
            <p className={s.address}>{o.address}</p>
            <p className={s.window}>{o.deliveryWindow}</p>
          </div>
          {o.total && (
            <>
              <div className={ui.divider} />
              <div className={s.paidRow}>
                <p className={s.small}>{o.status === 'awaiting_payment' ? STATUS_FA.awaiting_payment : STATUS_FA.paid}</p>
                <p className={s.paidAmount}>{o.total}</p>
              </div>
            </>
          )}
        </section>
      </div>
    </PageShell>
  );
}
