import { PageShell } from '../../components/layout/PageShell';
import { Icon } from '../../components/ui/Icon';
import { Action, PageIntro, ui } from '../../components/ui/ui';
import { getLastOrder } from '../../data/order';
import { faNumber } from '../../lib/format';
import { asset } from '../../lib/format';
import l from '../../styles/checkout-layout.module.css';
import s from './Tracking.module.css';

type MilestoneState = 'done' | 'current' | 'pending';

const milestones = (paidAt: string): { title: string; time: string; state: MilestoneState; icon: string }[] => [
  { title: 'ثبت و پرداخت سفارش', time: paidAt, state: 'done', icon: 'icons/check-16-dark.svg' },
  { title: 'پخت و بسته‌بندی تازه', time: 'در روز تحویل، چند ساعت پیش از ارسال', state: 'current', icon: 'icons/croissant.svg' },
  { title: 'در مسیر شما', time: 'با پیامک خبرت می‌کنیم', state: 'pending', icon: 'icons/truck-16-accent.svg' },
  { title: 'تحویل درِ خانه', time: 'در بازهٔ انتخابی شما', state: 'pending', icon: 'icons/package-check.svg' },
];
const ORDER_STEPS = true;

export default function Tracking() {
  const o = getLastOrder();
  const MILESTONES = milestones(o.paidAt);
  return (
    <PageShell>
      <div className={l.grid}>
        <div className={l.intro} style={{ gridRow: 1 }}>
          <PageIntro
            eyebrow={o.sample ? `نمونه سفارش • ${o.number}` : `سفارش ${o.number}`}
            title="لذت، در مسیر شماست."
            copy="از آخرین لایهٔ خمیر تا زنگ در؛ مسیر جعبه‌تان را اینجا ببینید."
          />
        </div>
        <div className={s.arrival}>
          <Icon src="icons/clock.svg" size={30} />
          <div className={s.arrivalInfo}>
            <p className={s.arrivalLabel}>بازهٔ تحویل</p>
            <p className={s.arrivalTime}>{o.deliveryWindow || '—'}</p>
          </div>
        </div>
        <div className={`${l.fullRow} ${s.banner}`} role="status">
          <p className={s.status}>
            <Icon src="icons/live-dot.svg" size={6} className={s.live} />
            {o.sample ? 'این یک سفارش نمونه است' : 'سفارش شما ثبت شد و در صف پخت است'}
          </p>
          <p className={s.disclaimer}>{o.sample ? 'هنوز سفارشی ثبت نکرده‌اید؛ اولین جعبه‌تان را بچینید.' : 'هر مرحله را با پیامک هم به شما خبر می‌دهیم.'}</p>
        </div>
      </div>

      <div className={s.columns}>
        {/* Order timeline (right) */}
        <section className={ui.card} aria-labelledby="timeline-title">
          <ol className={s.timeline}>
            <li>
              <h2 id="timeline-title" className={s.timelineTitle}>
                مسیر سفارش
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
          <section className={`${ui.card} ${s.route}`} aria-label="مسیر ارسال">
            <img src={asset('decor/route-contour-4.svg')} alt="" className={`${s.routeLayer} ${s.c1}`} />
            <img src={asset('decor/route-contour-3.svg')} alt="" className={`${s.routeLayer} ${s.c2}`} />
            <img src={asset('decor/route-contour-2.svg')} alt="" className={`${s.routeLayer} ${s.c3}`} />
            <img src={asset('decor/route-contour-1.svg')} alt="" className={`${s.routeLayer} ${s.c4}`} />
            <h2 className={s.routeTitle}>از کارگاه تا خانهٔ شما</h2>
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
            <p className={s.routeNote}>نمای شماتیک مسیر • موقعیت واقعی پیک نیست</p>
          </section>

          <section className={`${ui.card} ${s.support}`}>
            <p className={s.supportTitle}>برای تحویل، کنار شما هستیم.</p>
            <Action icon="icons/message-circle.svg" variant="secondary" block>
              گفت‌وگو با پشتیبانی
            </Action>
          </section>
        </div>

        {/* Shipment details (left) */}
        <section className={`${ui.card} ${s.details}`} aria-label="مشخصات مرسوله">
          <div className={s.detailsHead}>
            <h2 className={s.detailsTitle}>مشخصات مرسوله</h2>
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
            <p className={s.small}>۱ جعبه محافظ • ۳ شیرینی</p>
          </div>
          <div className={ui.divider} />
          <div className={`${s.stack} ${s.recipient}`}>
            <p className={s.strong}>گیرنده: {o.recipient}</p>
            <p className={s.address}>{o.address}</p>
            <p className={s.window}>{o.deliveryWindow}</p>
          </div>
          <div className={ui.divider} />
          <div className={s.paidRow}>
            <p className={s.small}>پرداخت‌شده</p>
            <p className={s.paidAmount}>{o.total}</p>
          </div>
        </section>
      </div>
    </PageShell>
  );
}
