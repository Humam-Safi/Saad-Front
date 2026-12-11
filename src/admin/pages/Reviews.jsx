import { useState } from 'react';
import { api } from '../../lib/api.js';
import { useQuery } from '../../lib/router.jsx';
import { date, relative } from '../../lib/format.js';
import { Icon } from '../../components/Icons.jsx';
import { Stars } from '../../components/Stars.jsx';
import { Badge, Button, Empty, ErrorState, Pagination, Select, Skeleton, Tabs, Textarea, useAsync, useToast, cx } from '../../components/ui.jsx';
import { PageHeader } from '../AdminLayout.jsx';
import { ToolbarSearch } from '../shared.jsx';

const TONE = { pending: 'warn', approved: 'success', hidden: 'neutral' };
const LABEL = { pending: 'بانتظار المراجعة', approved: 'معروض', hidden: 'مخفي' };

function ReviewItem({ review, onChange, onDeleted }) {
  const { toast, confirm } = useToast();
  const [busy, setBusy] = useState(null);
  const [replying, setReplying] = useState(false);
  const [reply, setReply] = useState(review.admin_reply || '');

  const patch = async (body, msg, key) => {
    setBusy(key);
    try {
      const res = await api.patch(`/admin/reviews/${review.id}`, body);
      onChange(res.review);
      if (msg) toast(msg);
      return true;
    } catch (e) {
      toast(e.message, 'error');
      return false;
    } finally {
      setBusy(null);
    }
  };
  const remove = async () => {
    if (!(await confirm({ title: 'حذف الرأي', message: `رح ينحذف رأي «${review.customer_name}» نهائياً`, confirmLabel: 'حذف', danger: true }))) return;
    try {
      await api.del(`/admin/reviews/${review.id}`);
      toast('انحذف الرأي');
      onDeleted();
    } catch (e) {
      toast(e.message, 'error');
    }
  };

  return (
    <article className={cx('card admin-review', `is-${review.status}`)}>
      <header className="admin-review-head">
        <div className="admin-review-who">
          <span className="review-avatar">{review.customer_name?.trim()?.[0] || '•'}</span>
          <div>
            <strong>{review.customer_name}</strong>
            <small className="muted">
              {[review.city, review.user_email && <span key="e" dir="ltr">{review.user_email}</span>].filter(Boolean).reduce((acc, x, i) => (i ? [...acc, ' · ', x] : [x]), [])}
            </small>
          </div>
        </div>
        <div className="admin-review-badges">
          {review.is_featured && <Badge tone="info">مثبّت</Badge>}
          <Badge tone={TONE[review.status]} dot>{LABEL[review.status]}</Badge>
        </div>
      </header>

      <div className="admin-review-rating">
        <Stars value={review.rating} size={18} />
        <span className="muted small" title={date(review.created_at, true)}>{relative(review.created_at)}</span>
        {review.order_number && <span className="admin-review-order">طلب #{review.order_number}</span>}
      </div>
      <p className="admin-review-text">{review.comment}</p>

      {review.admin_reply && !replying && (
        <div className="review-reply">
          <Icon name="inbox" size={16} />
          <div>
            <strong>ردّك</strong>
            <p>{review.admin_reply}</p>
          </div>
        </div>
      )}
      {replying && (
        <div className="admin-review-reply-edit">
          <Textarea rows={2} autoFocus value={reply} onChange={(e) => setReply(e.target.value)} maxLength={1000} placeholder="مثلاً: تسلم! منتظرينك بالطلبية الجاية 🤍" />
          <div className="detail-actions">
            <Button
              size="sm"
              loading={busy === 'reply'}
              onClick={async () => {
                if (await patch({ admin_reply: reply.trim() || null }, reply.trim() ? 'انحفظ الرد' : 'انشال الرد', 'reply')) setReplying(false);
              }}
            >
              حفظ الرد
            </Button>
            <Button size="sm" variant="ghost" onClick={() => { setReplying(false); setReply(review.admin_reply || ''); }}>
              إلغاء
            </Button>
          </div>
        </div>
      )}

      <footer className="admin-review-actions">
        {review.status !== 'approved' && (
          <Button size="sm" icon="check" loading={busy === 'approve'} onClick={() => patch({ status: 'approved' }, 'انعرض الرأي بالمتجر', 'approve')}>
            اعتماد ونشر
          </Button>
        )}
        {review.status !== 'hidden' && (
          <Button size="sm" variant="secondary" icon="eyeOff" loading={busy === 'hide'} onClick={() => patch({ status: 'hidden', is_featured: false }, 'انخفى الرأي', 'hide')}>
            إخفاء
          </Button>
        )}
        {review.status === 'approved' && (
          <Button size="sm" variant="secondary" icon="star" loading={busy === 'feature'} onClick={() => patch({ is_featured: !review.is_featured }, review.is_featured ? 'انشال التثبيت' : 'تثبّت بأول الآراء', 'feature')}>
            {review.is_featured ? 'إلغاء التثبيت' : 'تثبيت'}
          </Button>
        )}
        {!replying && (
          <Button size="sm" variant="ghost" icon="edit" onClick={() => setReplying(true)}>
            {review.admin_reply ? 'تعديل الرد' : 'رد'}
          </Button>
        )}
        <Button size="sm" variant="ghost" icon="trash" onClick={remove} className="admin-review-del">
          حذف
        </Button>
      </footer>
    </article>
  );
}

export default function Reviews() {
  const [query, setQuery] = useQuery();
  const page = Number(query.page || 1);
  const status = query.status || 'pending';
  const { data, error, loading, reload, setData } = useAsync(
    () => api.get('/admin/reviews', { page, limit: 20, status: status === 'all' ? undefined : status, rating: query.rating, search: query.search }),
    [page, status, query.rating, query.search],
  );
  const summary = data?.summary;

  return (
    <div>
      <PageHeader
        title="آراء العملاء"
        subtitle="الآراء الجديدة ما بتظهر بالمتجر إلا بعد ما تعتمدها. فيك تثبّت الأحلى منها وترد عليها."
        actions={
          <a href="/reviews" target="_blank" rel="noreferrer" className="btn btn-secondary btn-md">
            <Icon name="eye" size={18} />
            <span>صفحة الآراء بالمتجر</span>
          </a>
        }
      />

      {summary && (
        <div className="review-stats">
          <div className="card review-stat">
            <span className="muted small">متوسط التقييم (المعروض)</span>
            <div>
              <strong>{summary.count ? summary.average.toFixed(1) : '–'}</strong>
              <Stars value={summary.average} size={18} />
            </div>
          </div>
          <div className="card review-stat">
            <span className="muted small">آراء معروضة</span>
            <strong>{data.counts.approved}</strong>
          </div>
          <div className={cx('card review-stat', data.counts.pending && 'is-warn')}>
            <span className="muted small">بانتظار المراجعة</span>
            <strong>{data.counts.pending}</strong>
          </div>
          <div className="card review-stat review-dist">
            {[5, 4, 3, 2, 1].map((n) => (
              <div key={n}>
                <span>{n}★</span>
                <span className="rating-bar">
                  <i style={{ width: `${summary.count ? (summary.distribution[n] / summary.count) * 100 : 0}%` }} />
                </span>
                <small>{summary.distribution[n]}</small>
              </div>
            ))}
          </div>
        </div>
      )}

      <Tabs
        value={status}
        onChange={(v) => setQuery({ status: v === 'pending' ? undefined : v, page: undefined })}
        tabs={[
          { value: 'pending', label: 'بانتظار المراجعة', count: data?.counts?.pending },
          { value: 'approved', label: 'معروضة', count: data?.counts?.approved },
          { value: 'hidden', label: 'مخفية', count: data?.counts?.hidden },
          { value: 'all', label: 'الكل' },
        ]}
      />
      <div className="toolbar">
        <ToolbarSearch value={query.search} onChange={(v) => setQuery({ search: v, page: undefined })} placeholder="الاسم، النص، أو المدينة" />
        <Select value={query.rating || ''} onChange={(e) => setQuery({ rating: e.target.value, page: undefined })}>
          <option value="">كل التقييمات</option>
          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n} value={n}>{'★'.repeat(n)} ({n})</option>
          ))}
        </Select>
      </div>

      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : !data ? (
        <Skeleton style={{ height: 320, borderRadius: 18 }} />
      ) : data.data.length === 0 ? (
        <Empty icon="star" title={status === 'pending' ? 'ما في آراء جديدة' : 'ما في آراء هون'} text={status === 'pending' ? 'لما زبون يكتب رأيه من صفحة الآراء رح يظهر هون لتراجعه' : 'جرّب تغيّر الفلتر'} />
      ) : (
        <>
          <div className={cx('admin-reviews', loading && 'is-loading')}>
            {data.data.map((r) => (
              <ReviewItem
                key={r.id}
                review={r}
                onChange={(updated) => {
                  // Leave the card in place so the admin sees what happened; counters refresh from the server.
                  setData((d) => ({ ...d, data: d.data.map((x) => (x.id === updated.id ? updated : x)) }));
                  api.get('/admin/reviews', { limit: 1 }).then((r2) => setData((d) => ({ ...d, counts: r2.counts, summary: r2.summary }))).catch(() => {});
                }}
                onDeleted={reload}
              />
            ))}
          </div>
          <Pagination meta={data.meta} onChange={(p) => setQuery({ page: p })} />
        </>
      )}
    </div>
  );
}
