import { useState } from 'react';
import { api } from '../../lib/api.js';
import { useQuery } from '../../lib/router.jsx';
import { useAuth } from '../../lib/store.jsx';
import { date, relative } from '../../lib/format.js';
import { Badge, Button, Empty, ErrorState, Field, IconButton, Input, Modal, Pagination, Select, Skeleton, Switch, Tabs, useAsync, useToast, cx } from '../../components/ui.jsx';
import { PageHeader } from '../AdminLayout.jsx';
import { ToolbarSearch } from '../shared.jsx';
import { PasswordInput } from '../../store/pages/Auth.jsx';

function UserModal({ user, onClose, onSaved }) {
  const { toast } = useToast();
  const isNew = !user;
  const [form, setForm] = useState({ name: user?.name || '', email: user?.email || '', phone: user?.phone || '', role: user?.role || 'customer', is_active: user?.is_active ?? true, password: '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const save = async () => {
    setSaving(true);
    try {
      const body = { name: form.name, email: form.email, phone: form.phone || null, role: form.role, is_active: form.is_active };
      if (form.password) body.password = form.password;
      if (isNew) await api.post('/admin/users', body);
      else await api.patch(`/admin/users/${user.id}`, body);
      toast(isNew ? 'انضاف المستخدم' : 'انحفظت التعديلات');
      onSaved();
      onClose();
    } catch (e) {
      setErrors(e.details || {});
      toast(e.message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  return (
    <Modal
      open
      onClose={onClose}
      title={isNew ? 'مستخدم جديد' : `تعديل: ${user.name}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>إلغاء</Button>
          <Button onClick={save} loading={saving}>حفظ</Button>
        </>
      }
    >
      <div className="form-grid">
        <Field label="الاسم" error={errors.name} required>
          <Input value={form.name} onChange={set('name')} />
        </Field>
        <Field label="الموبايل" error={errors.phone}>
          <Input dir="ltr" value={form.phone} onChange={set('phone')} />
        </Field>
        <Field label="البريد الإلكتروني" error={errors.email} required className="span-2">
          <Input dir="ltr" type="email" value={form.email} onChange={set('email')} />
        </Field>
        <Field label="الدور">
          <Select value={form.role} onChange={set('role')}>
            <option value="customer">زبون</option>
            <option value="admin">أدمن (كل الصلاحيات)</option>
          </Select>
        </Field>
        <Field label={isNew ? 'كلمة السر' : 'كلمة سر جديدة'} error={errors.password} hint={isNew ? '8 محارف على الأقل' : 'اتركها فاضية إذا ما بدك تغيّرها'} required={isNew}>
          <PasswordInput value={form.password} onChange={set('password')} autoComplete="new-password" />
        </Field>
      </div>
      <Switch checked={form.is_active} onChange={(v) => setForm({ ...form, is_active: v })} label="الحساب فعّال (المعطّل ما بيقدر يسجل دخول)" />
    </Modal>
  );
}

export default function Users() {
  const { user: me } = useAuth();
  const { toast, confirm } = useToast();
  const [query, setQuery] = useQuery();
  const [editing, setEditing] = useState(undefined);
  const page = Number(query.page || 1);
  const { data, error, loading, reload } = useAsync(
    () => api.get('/admin/users', { page, limit: 20, role: query.role, search: query.search, sort: query.sort }),
    [page, query.role, query.search, query.sort],
  );
  const remove = async (u) => {
    if (!(await confirm({ title: 'حذف المستخدم', message: `حذف حساب ${u.name}؟ طلباته بتضل محفوظة بدون ربط بالحساب.`, confirmLabel: 'حذف', danger: true }))) return;
    try {
      await api.del(`/admin/users/${u.id}`);
      toast('انحذف المستخدم');
      reload();
    } catch (e) {
      toast(e.message, 'error');
    }
  };
  return (
    <div>
      <PageHeader title="المستخدمين" subtitle="الإدارة والزبائن. الزائر ما بيحتاج حساب ليتصفح أو يطلب." actions={<Button icon="plus" onClick={() => setEditing(null)}>مستخدم جديد</Button>} />
      <Tabs
        value={query.role || ''}
        onChange={(v) => setQuery({ role: v || undefined, page: undefined })}
        tabs={[
          { value: '', label: 'الكل' },
          { value: 'admin', label: 'الإدارة', count: data?.counts?.admins },
          { value: 'customer', label: 'الزبائن', count: data?.counts?.customers },
        ]}
      />
      <div className="toolbar">
        <ToolbarSearch value={query.search} onChange={(v) => setQuery({ search: v, page: undefined })} placeholder="الاسم، الإيميل أو الموبايل" />
        <Select value={query.sort || 'newest'} onChange={(e) => setQuery({ sort: e.target.value })}>
          <option value="newest">الأحدث</option>
          <option value="oldest">الأقدم</option>
          <option value="name">الاسم</option>
          <option value="last_login">آخر دخول</option>
        </Select>
      </div>
      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : !data ? (
        <Skeleton style={{ height: 300, borderRadius: 18 }} />
      ) : data.data.length === 0 ? (
        <Empty icon="users" title="ما في مستخدمين" />
      ) : (
        <div className={cx('card table-card', loading && 'is-loading')}>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>المستخدم</th>
                  <th>الموبايل</th>
                  <th>الدور</th>
                  <th>الحالة</th>
                  <th>آخر دخول</th>
                  <th>انضم</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.data.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div className="cell-user">
                        <span className="avatar">{u.name[0]}</span>
                        <span>
                          <strong>{u.name}</strong>
                          <small className="muted" dir="ltr">{u.email}</small>
                        </span>
                      </div>
                    </td>
                    <td dir="ltr" className="num">{u.phone || '—'}</td>
                    <td>
                      <Badge tone={u.role === 'admin' ? 'dark' : 'neutral'}>{u.role === 'admin' ? 'أدمن' : 'زبون'}</Badge>
                    </td>
                    <td>
                      <Badge tone={u.is_active ? 'success' : 'danger'} dot>{u.is_active ? 'فعّال' : 'معطّل'}</Badge>
                    </td>
                    <td className="muted">{u.last_login_at ? relative(u.last_login_at) : '—'}</td>
                    <td className="muted">{date(u.created_at)}</td>
                    <td>
                      <div className="row-actions">
                        <IconButton icon="edit" size={17} label="تعديل" onClick={() => setEditing(u)} />
                        {u.id !== me.id && <IconButton icon="trash" size={17} label="حذف" onClick={() => remove(u)} />}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination meta={data.meta} onChange={(p) => setQuery({ page: p })} />
        </div>
      )}
      {editing !== undefined && <UserModal user={editing} onClose={() => setEditing(undefined)} onSaved={reload} />}
    </div>
  );
}
