import { useEffect, useState } from 'react';
import { api, API_ORIGIN } from '../../lib/api.js';
import { useSettings } from '../../lib/store.jsx';
import { num } from '../../lib/format.js';
import { Icon } from '../../components/Icons.jsx';
import { Button, ErrorState, Field, Input, Skeleton, Textarea, useAsync, useToast } from '../../components/ui.jsx';
import { PageHeader } from '../AdminLayout.jsx';

export default function Settings() {
  const { toast } = useToast();
  const { reload: reloadPublic } = useSettings();
  const { data, error, reload } = useAsync(() => api.get('/admin/settings'), []);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data?.settings) setForm({ ...data.settings, usd_rate: data.settings.usd_rate ?? '' });
  }, [data]);

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!form) return <Skeleton style={{ height: 400, borderRadius: 18 }} />;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const body = { ...form, usd_rate: form.usd_rate === '' ? null : Number(form.usd_rate) };
      for (const k of ['store_phone', 'whatsapp', 'instagram', 'tiktok', 'delivery_note']) body[k] = body[k] || null;
      await api.patch('/admin/settings', body);
      toast('انحفظت الإعدادات');
      reloadPublic();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save}>
      <PageHeader title="الإعدادات" actions={<Button type="submit" icon="check" loading={saving}>حفظ</Button>} />
      <div className="settings-grid">
        <section className="card">
          <div className="card-head">
            <h3>العملة</h3>
          </div>
          <Field label="سعر صرف الدولار (كم ليرة بالدولار)" hint="إذا تركته فاضي الأسعار بتظهر بالليرة بس. إذا عبّيته لوحة التحكم بتعرض المبالغ بالدولار، والزبون بيقدر يحوّل للدولار.">
            <Input type="number" min="0" value={form.usd_rate} onChange={set('usd_rate')} placeholder="مثلاً 11000" />
          </Field>
          {form.usd_rate && (
            <p className="muted small">
              مثال: قطعة بـ 220,000 ل.س = ${num(220000 / Number(form.usd_rate))}
            </p>
          )}
        </section>
        <section className="card">
          <div className="card-head">
            <h3>معلومات المتجر</h3>
          </div>
          <div className="form-grid">
            <Field label="اسم المتجر">
              <Input value={form.store_name || ''} onChange={set('store_name')} />
            </Field>
            <Field label="رقم الهاتف">
              <Input dir="ltr" value={form.store_phone || ''} onChange={set('store_phone')} />
            </Field>
            <Field label="واتساب" hint="مع رمز الدولة، مثلاً 963944123456">
              <Input dir="ltr" value={form.whatsapp || ''} onChange={set('whatsapp')} />
            </Field>
            <Field label="إنستغرام" hint="اسم الحساب أو الرابط">
              <Input dir="ltr" value={form.instagram || ''} onChange={set('instagram')} />
            </Field>
            <Field label="تيك توك">
              <Input dir="ltr" value={form.tiktok || ''} onChange={set('tiktok')} />
            </Field>
            <Field label="ملاحظة التوصيل" className="span-2">
              <Textarea rows={2} value={form.delivery_note || ''} onChange={set('delivery_note')} />
            </Field>
          </div>
        </section>
        <section className="card">
          <div className="card-head">
            <h3>الاتصال بالخادم</h3>
          </div>
          <p className="muted small">الواجهة متصلة بالـ API على:</p>
          <code className="code-line" dir="ltr">{API_ORIGIN}</code>
          <a className="text-link" href={`${API_ORIGIN}/docs`} target="_blank" rel="noreferrer">
            <Icon name="globe" size={15} /> توثيق الـ API
          </a>
        </section>
      </div>
    </form>
  );
}
