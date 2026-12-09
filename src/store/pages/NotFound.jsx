import { useI18n } from '../../lib/i18n.jsx';
import { Link } from '../../lib/router.jsx';
import { LogoMark } from '../../components/Logo.jsx';

export default function NotFound() {
  const { t } = useI18n();
  return (
    <div className="container notfound">
      <span className="notfound-code">404</span>
      <LogoMark height={40} />
      <h1>{t('notFound')}</h1>
      <p className="muted">{t('notFoundText')}</p>
      <Link to="/" className="btn btn-primary btn-md">
        <span>{t('backHome')}</span>
      </Link>
    </div>
  );
}
