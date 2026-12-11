import { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';
import { useI18n } from '../../lib/i18n.jsx';
import { Link, useQuery } from '../../lib/router.jsx';
import { useAuth } from '../../lib/store.jsx';
import { date } from '../../lib/format.js';
import { Icon } from '../../components/Icons.jsx';
import { LogoMark } from '../../components/Logo.jsx';
import { Stars, StarInput } from '../../components/Stars.jsx';
import { Button, Field, Input, Skeleton, Textarea, useAsync, useToast, cx } from '../../components/ui.jsx';

const MAX = 1000;

export function ReviewCard({ review, compact }) {
  const { t, lang } = useI18n();
  return (
    <article className={cx('review-card', review.is_featured && 'is-featured', compact && 'is-compact')}>
      <div className="review-top">
        <Stars value={review.rating} size={compact ? 15 : 17} />
        {review.is_featured && <span className="review-pin">{t('featuredReview')}</span>}
      </div>
      <p className="review-text">{review.comment}</p>
      {review.admin_reply && !compact && (
        <div className="review-reply">
          <LogoMark height={14} />
          <div>
            <strong>{t('saadReply')}</strong>
            <p>{review.admin_reply}</p>
          </div>
        </div>
      )}
      <footer className="review-meta">
        <span className="review-avatar">{review.customer_name?.trim()?.[0] || '•'}</span>
        <div>
          <strong>{review.customer_name}</strong>
          <span>
            {[review.city, date(review.created_at, false, lang)].filter(Boolean).join(' · ')}
          </span>
        </div>
        {review.verified_order && (
          <span className="review-verified" title={t('verifiedOrder')}>
            <Icon name="check" size={13} stroke={2.4} /> {t('verifiedOrder')}
          </span>
        )}
      </footer>
    </article>
  );
}

export function RatingSummary({ summary, active, onPick }) {
  const { t } = useI18n();
  const max = Math.max(1, ...Object.values(summary.distribution));
  return (
    <div className="rating-summary">
      <div className="rating-big">
        <strong>{summary.count ? summary.average.toFixed(1) : '–'}</strong>
        <Stars value={summary.average} size={20} />
        <span>
          {summary.count} {t('reviewsCount')}
        </span>
      </div>
      <ul className="rating-bars">
        {[5, 4, 3, 2, 1].map((n) => (
          <li key={n}>
            <button type="button" className={cx(active === n && 'is-active')} onClick={() => onPick?.(active === n ? undefined : n)} disabled={!onPick || !summary.distribution[n]}>
              <span className="rating-bar-label">
                {n} <Icon name="star" size={13} />
              </span>
              <span className="rating-bar">
                <i style={{ width: `${(summary.distribution[n] / max) * 100}%` }} />
              </span>
              <span className="rating-bar-count">{summary.distribution[n]}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ReviewForm({ initialOrder }) {
  const { t } = useI18n();
  const { user } = useAuth();
  const { toast } = useToast();
  const [form, setForm] = useState({ customer_name: user?.role === 'customer' ? user.name : '', city: '', order_number: initialOrder || '', rating: 0, comment: '' });
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const ratingLabels = [t('rate1'), t('rate2'), t('rate3'), t('rate4'), t('rate5')];

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.customer_name.trim()) errs.customer_name = t('required');
    if (!form.rating) errs.rating = t('pickStars');
    if (form.comment.trim().length < 3) errs.comment = t('writeComment');
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSending(true);
    try {
      await api.post('/reviews', {
        customer_name: form.customer_name.trim(),
        city: form.city.trim() || undefined,
        order_number: String(form.order_number).trim() || undefined,
        rating: form.rating,
        comment: form.comment.trim(),
      });
      setDone(true);
    } catch (err) {
      if (err.details && typeof err.details === 'object') setErrors(err.details);
      toast(err.message, 'error');
    } finally {
      setSending(false);
    }
  };

  if (done) {
    return (
      <div className="card review-form is-done">
        <div className="success-icon">
          <Icon name="check" size={30} stroke={2.2} />
        </div>
        <h3>{t('reviewThanks')}</h3>
        <p className="muted">{t('reviewPending')}</p>
        <Button
          variant="secondary"
          onClick={() => {
            setDone(false);
            setForm((f) => ({ ...f, rating: 0, comment: '', order_number: '' }));
          }}
        >
          {t('writeAnother')}
        </Button>
      </div>
    );
  }

  return (
    <form className="card review-form" onSubmit={submit} noValidate id="write">
      <h2>{t('shareOpinion')}</h2>
      <p className="muted small">{t('shareOpinionText')}</p>
      <div className="review-form-stars">
        <StarInput value={form.rating} onChange={(rating) => setForm((f) => ({ ...f, rating }))} labels={ratingLabels} invalid={!!errors.rating} />
        {errors.rating && <span className="field-error">{errors.rating}</span>}
      </div>
      <Field label={t('yourComment')} error={errors.comment} required>
        <Textarea rows={4} maxLength={MAX} value={form.comment} onChange={set('comment')} placeholder={t('commentPlaceholder')} />
        <span className="char-count">
          {form.comment.length}/{MAX}
        </span>
      </Field>
      <div className="form-grid">
        <Field label={t('name')} error={errors.customer_name} required>
          <Input value={form.customer_name} onChange={set('customer_name')} autoComplete="name" maxLength={60} />
        </Field>
        <Field label={t('cityOptional')} error={errors.city}>
          <Input value={form.city} onChange={set('city')} maxLength={60} placeholder={t('cityPlaceholder')} />
        </Field>
        <Field label={t('orderNumberOptional')} error={errors.order_number} hint={t('orderNumberHint')} className="span-2">
          <Input value={form.order_number} onChange={set('order_number')} inputMode="numeric" dir="ltr" placeholder="1034" />
        </Field>
      </div>
      <Button type="submit" size="lg" block loading={sending} icon="star">
        {t('sendReview')}
      </Button>
    </form>
  );
}

export default function Reviews() {
  const { t } = useI18n();
  const [query, setQuery] = useQuery();
  const rating = query.rating ? Number(query.rating) : undefined;
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const { data, loading, error, reload } = useAsync(() => api.get('/reviews', { page, limit: 12, rating }), [page, rating]);

  const pickRating = (n) => {
    setPage(1);
    setQuery({ rating: n });
  };
  // Links like /reviews#write jump straight to the form.
  useEffect(() => {
    if (window.location.hash === '#write') setTimeout(() => document.getElementById('write')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }, []);
  useEffect(() => {
    if (!data) return;
    setItems((prev) => (data.meta.page === 1 ? data.data : [...prev, ...data.data.filter((r) => !prev.some((p) => p.id === r.id))]));
  }, [data]);

  const summary = data?.summary;
  const hasMore = data && data.meta.page < data.meta.total_pages;

  return (
    <div className="container reviews-page">
      <header className="page-head">
        <span className="kicker">{t('reviews')}</span>
        <h1>{t('reviewsTitle')}</h1>
        <p className="muted">{t('reviewsSubtitle')}</p>
        <a href="#write" className="btn btn-primary btn-md only-mobile reviews-jump">
          <Icon name="star" size={18} />
          <span>{t('writeReview')}</span>
        </a>
      </header>

      <div className="reviews-layout">
        <div className="reviews-main">
          {summary ? (
            <div className="card">
              <RatingSummary summary={summary} active={rating} onPick={pickRating} />
            </div>
          ) : (
            <Skeleton style={{ height: 170, borderRadius: 20 }} />
          )}

          {rating && (
            <div className="reviews-filter">
              <span>
                {t('showing')} <Stars value={rating} size={14} />
              </span>
              <button type="button" className="text-link" onClick={() => pickRating(undefined)}>
                {t('clear')}
              </button>
            </div>
          )}

          {error && !items.length ? (
            <div className="empty is-error">
              <p>{error.message}</p>
              <Button variant="secondary" onClick={reload}>{t('retry')}</Button>
            </div>
          ) : !data && !items.length ? (
            <div className="reviews-grid">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} style={{ height: 160, borderRadius: 20 }} />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="reviews-empty">
              <Icon name="star" size={30} />
              <h3>{rating ? t('noReviewsFilter') : t('noReviews')}</h3>
              <p className="muted">{t('beFirst')}</p>
            </div>
          ) : (
            <>
              <div className={cx('reviews-grid', loading && 'is-loading')}>
                {items.map((r) => (
                  <ReviewCard key={r.id} review={r} />
                ))}
              </div>
              {hasMore && (
                <div className="center">
                  <Button variant="secondary" onClick={() => setPage((p) => p + 1)} loading={loading}>
                    {t('loadMore')}
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
        <aside className="reviews-side">
          <ReviewForm initialOrder={query.order} />
        </aside>
      </div>
    </div>
  );
}

/** Home page strip: summary + latest/featured approved reviews. */
export function ReviewsStrip() {
  const { t } = useI18n();
  const { data } = useAsync(() => api.get('/reviews', { limit: 6 }), []);
  if (!data) return null;
  const { summary } = data;
  return (
    <section className="section container reviews-strip">
      <div className="section-head">
        <div>
          <span className="kicker">{t('reviews')}</span>
          <h2>{t('reviewsTitle')}</h2>
        </div>
        {summary.count > 0 && (
          <Link to="/reviews" className="link-arrow">
            {t('allReviews')} <Icon name="arrowLeft" size={18} className="flip-ltr" />
          </Link>
        )}
      </div>
      {summary.count === 0 ? (
        <div className="reviews-cta card">
          <Stars value={5} size={22} />
          <div>
            <h3>{t('noReviews')}</h3>
            <p className="muted">{t('beFirst')}</p>
          </div>
          <Link to="/reviews#write" className="btn btn-primary btn-md">
            <span>{t('writeReview')}</span>
          </Link>
        </div>
      ) : (
        <div className="reviews-strip-body">
          <div className="reviews-strip-score">
            <strong>{summary.average.toFixed(1)}</strong>
            <Stars value={summary.average} size={18} />
            <span>
              {summary.count} {t('reviewsCount')}
            </span>
            <Link to="/reviews#write" className="btn btn-secondary btn-sm">
              <span>{t('writeReview')}</span>
            </Link>
          </div>
          <div className="reviews-scroller">
            {data.data.map((r) => (
              <ReviewCard key={r.id} review={r} compact />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
