import { Link, NavLink } from 'react-router-dom';
import { Icon } from '../ui/Icon';
import { fill, TEXTS } from '../../data/site';
import { useCart } from '../../state/cart';
import { faNumber } from '../../lib/format';
import { AccountButton } from './AccountButton';
import s from './Header.module.css';

export function Header() {
  const { count } = useCart();

  return (
    <header>
      <nav className={s.nav} aria-label="اصلی">
        {/* Right side (RTL start): brand lockup */}
        <Link to="/" className={s.brand} aria-label="چوکوبار — صفحه اصلی">
          <Icon src="logo/logo-mark.png" size={56} height={50} />
          <span className={s.wordmark}>
            <span className={s.wordmarkTop}>چوکو</span>
            <span className={s.wordmarkBottom}>بار</span>
          </span>
          <span className={s.dailyBake}>
            <Icon src="icons/freshness-dot.svg" size={5} />
            {TEXTS.header_tagline}
          </span>
        </Link>

        {/* Left side (RTL end): shopping controls */}
        <div className={s.controls}>
          <NavLink
            to="/collection"
            className={({ isActive }) => `${s.link} ${s.collectionLink} ${isActive ? s.linkActive : ''}`}
            style={{ color: 'var(--color-text)' }}
          >
            {TEXTS.nav_collection}
          </NavLink>
          <span className={s.separator} aria-hidden />
          <NavLink to="/order/tracking" className={({ isActive }) => `${s.link} ${isActive ? s.linkActive : ''}`}>
            {TEXTS.nav_tracking}
          </NavLink>
          <AccountButton />
          <Link to="/cart" className={s.basket}>
            <Icon src="icons/shopping-bag.svg" size={17} />
            {fill(TEXTS.nav_cart, { تعداد: faNumber(count) })}
          </Link>
        </div>
      </nav>
      <div className={s.baseline} aria-hidden />
    </header>
  );
}
