import {BUSINESS} from "../../data/business";
import s from './TrustBadges.module.css';

function License({ icon, title, number, issuer }: { icon: string; title: string; number: string; issuer: string }) {
const ready = Boolean (number);
return (
    <div className={`${s.badge} ${ready ? s.ready : s.pending}`}>
        <span className={s.icon} aria-hidden>
            {icon}
        </span>
        <span className={s.text}>
            <b>{title}</b>
        <small>{ready ? `${issuer ? `${issuer} • ` : ''}شماره ${number}` : 'در حال دریافت • به‌زودی'}</small>
        </span>
    </div>
);}

export function TrustBadges() {
    const { enamadHtml, licenses } = BUSINESS;
    return (
        <div className={s.row} aria-label="نمادها و مجوزها">
            {enamadHtml ? (
                // the exact <a><img></a> snippet from enamad.ir
                <div className={s.enamad} dangerouslySetInnerHTML={{ __html: enamadHtml }} />
            ) : (
                <License icon="🛡️" title="نماد اعتماد الکترونیکی" number="" issuer="" />
            )}
            <License icon="📜" {...licenses.business} />
            <License icon="🩺" {...licenses.health} />
        </div>
    );
}