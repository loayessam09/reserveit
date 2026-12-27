import { Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader';

export default function NotFound() {
  return (
    <section className="container page">
      <PageHeader eyebrow="Error 404" title="Not found">
        <p>There is no page at this address.</p>
      </PageHeader>
      <Link to="/" className="btn btn--primary">
        ▶ Back to home
      </Link>
    </section>
  );
}
