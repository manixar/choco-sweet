import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { PageShell } from '../../components/layout/PageShell';
import { Icon } from '../../components/ui/Icon';
import { Action, ui } from '../../components/ui/ui';
import { Reviews } from '../../components/reviews/Reviews';
import { getProduct, products, type ProductStory } from '../../data/products';
import { TEXTS } from '../../data/site';
import { dealFor } from '../../lib/deal';
import { useBuy } from '../../state/location';
import { loadDetail } from '../../services/catalog';
import { asset, faIndex, toman } from '../../lib/format';
import s from './Product.module.css';

const STAGE_WIDTH = 1344;
/** where the pastry dock starts on the 1344×759 stage (see .dock) */
const DOCK_TOP = 680;

/**
 * The stage is drawn at a fixed height. A pastry with many options makes the story column taller,
 * so the dock (and the page under it) moves down by the overflow instead of covering the buttons.
 */
function useStoryOverflow(slugKey: string) {
  const storyRef = useRef<HTMLElement>(null);
  const [extra, setExtra] = useState(0);
  useLayoutEffect(() => {
    const el = storyRef.current;
    if (!el) return;
    const measure = () => setExtra(Math.max(0, Math.ceil(el.offsetTop + el.offsetHeight + 24 - DOCK_TOP)));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [slugKey]);
  return { storyRef, extra };
}

function useStageScale() {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setScale(Math.min(1, entry.contentRect.width / STAGE_WIDTH)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return { ref, scale };
}

export default function Product() {
  const { slug = '' } = useParams();
  const baseSlug = slug.split('~')[0];
  const product = getProduct(baseSlug);
  const [variantId, setVariantId] = useState<string | undefined>(() => slug.split('~')[1]);
  const variant =
    product?.variants?.find((v) => v.id === variantId) ??
    product?.variants?.find((v) => v.id === product.defaultVariant) ??
    product?.variants?.[0];
  const deal = product && dealFor({ ...product, noDeal: variant?.noDeal ?? product.noDeal });
  const buy = useBuy();

  // options and their prices come from the server (no-op in demo mode)
  useEffect(() => {
    loadDetail(baseSlug).catch(() => undefined);
  }, [baseSlug]);
  const [showLayers, setShowLayers] = useState(true);
  const { ref, scale } = useStageScale();
  const { storyRef, extra } = useStoryOverflow(baseSlug);
  const dockRef = useRef<HTMLElement>(null);

  // Keep the current pastry centred in the scrollable dock.
  useLayoutEffect(() => {
    const dock = dockRef.current;
    const active = dock?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!dock || !active) return;
    const d = dock.getBoundingClientRect();
    const a = active.getBoundingClientRect();
    dock.scrollTo({ left: dock.scrollLeft + (a.left + a.width / 2) - (d.left + d.width / 2), behavior: 'instant' });
  }, [slug]);

  if (!product || !product.hasPage) return <Navigate to="/" replace />;

  return (
    <PageShell watermark="bold" ambient={product.ambient} footer={false}>
      <div ref={ref} className={s.viewport} style={{ ['--scale' as string]: scale, ['--extra' as string]: `${extra}px` }}>
        <div className={s.stage}>
          {/* Layers in Figma stacking order, bottom → top */}
          <div className={`${s.abs} ${s.shadow}`} aria-hidden>
            <img src={asset('decor/floating-shadow.svg')} alt="" />
          </div>
          <img src={asset('decor/precision-orbit.svg')} alt="" aria-hidden className={`${s.abs} ${s.precisionOrbit}`} />
          <img src={asset('decor/inner-orbit.svg')} alt="" aria-hidden className={`${s.abs} ${s.innerOrbit}`} />
          <img
            key={variant?.image ?? product.images.floating}
            src={asset(variant?.image ?? product.images.floating!)}
            alt={variant ? `${product.name} ${variant.label}` : product.name}
            className={`${s.abs} ${s.pastry} ${s.pastrySwap}`}
          />

          <section ref={storyRef} className={`${s.abs} ${s.story}`}>
            <p className={s.category}>
              <span className={s.accent} aria-hidden />
              {product.categoryLabel}
            </p>
            <h1 className={s.title}>
              <span>{product.titleLines[0]}</span>
              <span>{product.titleLines[1]}</span>
            </h1>
            <p className={s.description}>{product.description}</p>
            {product.variants && (
              <div className={s.sizes} role="radiogroup" aria-label={product.variantsLabel ?? 'انتخاب اندازه'}>
                {product.variants.map((v) => {
                  const on = v.id === variant?.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      className={`${s.size} ${on ? s.sizeActive : ''}`}
                      onClick={() => setVariantId(v.id)}
                    >
                      <img src={asset(v.thumb ?? product.images.thumb ?? product.images.portrait)} alt="" className={s.sizeThumb} />
                      <span className={s.sizeText}>
                        <b>{v.label}</b>
                        <small>{v.detail}</small>
                      </span>
                      <span className={s.sizePrice}>{toman(v.price)}</span>
                    </button>
                  );
                })}
              </div>
            )}
            <div className={s.purchase}>
              <Action icon="icons/plus-18-dark.svg" block onClick={() => buy(variant ? `${product.slug}~${variant.id}` : product.slug)}>
                {TEXTS.prod_add} • {toman(variant?.price ?? product.price)}
              </Action>
              <Action
                icon="icons/layers.svg"
                variant="secondary"
                block
                onClick={() => setShowLayers((v) => !v)}
              >
                {TEXTS.prod_layers}
              </Action>
              {deal && <p className={s.dealHint}>🎁 {deal.title}</p>}
              <p className={s.allergens}>{product.allergens}</p>
            </div>
          </section>

          <section className={`${s.abs} ${s.specs} ${ui.card} ${ui.glass}`} aria-label={TEXTS.prod_specs}>
            <div className={s.specsHeading}>
              <span>{TEXTS.prod_specs}</span>
              <Icon src="icons/freshness-dot.svg" size={5} />
            </div>
            <Spec icon="icons/weight.svg" label={TEXTS.prod_weight} value={product.specs.weight} />
            <Spec icon="icons/thermometer.svg" label={TEXTS.prod_temp} value={product.specs.serveTemp} />
            <Spec icon="icons/timer.svg" label={TEXTS.prod_proof} value={product.specs.proof} last />
          </section>

          <div className={`${s.annotations} ${showLayers ? '' : s.annotationsHidden}`} aria-hidden={!showLayers}>
            <div className={`${s.abs} ${s.leaderTop}`}>
              <img src={asset('decor/leader-top.svg')} alt="" />
            </div>
            <div className={`${s.abs} ${s.leaderBottom}`}>
              <img src={asset('decor/leader-bottom.svg')} alt="" />
            </div>
            <p className={`${s.abs} ${s.tooltip} ${s.tooltipTop}`}>
              <Icon src="decor/ingredient-dot.svg" size={4} />
              {product.ingredients.top}
            </p>
            <Icon src="decor/hotspot-halo.svg" size={24} className={`${s.abs} ${s.halo} ${s.haloTop}`} />
            <Icon src="decor/hotspot.svg" size={6} className={`${s.abs} ${s.dotTop}`} />
            <p className={`${s.abs} ${s.tooltip} ${s.tooltipBottom}`}>
              <Icon src="decor/ingredient-dot.svg" size={4} />
              {product.ingredients.bottom}
            </p>
            <Icon src="decor/hotspot-halo.svg" size={24} className={`${s.abs} ${s.halo} ${s.haloBottom}`} />
            <Icon src="decor/hotspot.svg" size={6} className={`${s.abs} ${s.dotBottom}`} />
          </div>

          <p className={`${s.abs} ${s.caption}`}>
            <span className={s.rule} />
            {TEXTS.signature}
            <span className={s.rule} />
          </p>

          <p className={`${s.abs} ${s.indicator}`} dir="ltr">
            {faIndex(product.index)} / {faIndex(products.length)}
          </p>

          <nav ref={dockRef} className={`${s.abs} ${s.dock}`} aria-label="کالکشن شیرینی‌ها">
            {products.map((p) => {
              const label = `${faIndex(p.index)}. ${p.name}`; // used for pastries without a page
              const active = p.slug === product.slug;
              const cls = `${s.choice} ${active ? s.choiceActive : ''}`;
              return p.hasPage ? (
                <Link key={p.slug} to={`/product/${p.slug}`} className={cls} aria-current={active ? 'page' : undefined}>
                  <img src={asset(p.images.thumb ?? p.images.portrait)} alt="" className={s.choiceThumb} loading="lazy" />
                  <span className={s.choiceLabel}>
                    <span className={s.choiceNo}>{faIndex(p.index)}.</span> {p.name}
                  </span>
                </Link>
              ) : (
                <span key={p.slug} className={cls} title="صفحهٔ این محصول در فایل طراحی نیست">
                  {label}
                </span>
              );
            })}
          </nav>
        </div>
      </div>
      {product.story && (
        <ProductStory story={product.story} image={product.images.portrait} name={product.name} />
      )}
      <Reviews key={baseSlug} slug={baseSlug} name={product.name} />
    </PageShell>
  );
}

function ProductStory({ story, image, name }: { story: ProductStory; image: string; name: string }) {
  return (
    <section className={s.tale} aria-labelledby="product-story-title">
      <div className={s.taleArt} aria-hidden>
        <img src={asset(image)} alt="" loading="lazy" />
      </div>
      <div className={s.taleText}>
        <p className={s.taleKicker}>
          <span className={s.accent} aria-hidden />
          {story.kicker}
        </p>
        <h2 id="product-story-title" className={s.taleTitle}>
          {story.title}
        </h2>
        {story.paragraphs.map((p, i) => (
          <p key={i} className={`${s.taleParagraph} ${i === 0 ? s.taleLead : ''}`}>
            {p}
          </p>
        ))}
        {story.signature && <p className={s.taleSignature}>{story.signature}</p>}
        <span className={s.srOnly}>{name}</span>
      </div>
    </section>
  );
}

function Spec({ icon, label, value, last }: { icon: string; label: string; value: string; last?: boolean }) {
  return (
    <div className={s.spec}>
      <div className={s.metric}>
        <div className={s.metricInfo}>
          <span className={s.metricLabel}>{label}</span>
          <span className={s.metricValue}>{value}</span>
        </div>
        <Icon src={icon} size={20} />
      </div>
      {!last && <div className={ui.divider} />}
    </div>
  );
}

