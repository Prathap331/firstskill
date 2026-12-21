import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="container flow">
      <title>Page not found — first skill</title>
      <section className="card confirm">
        <h1>We can’t find that page</h1>
        <p className="lead lead--sm">The link may be old or mistyped.</p>
        <Link to="/" className="btn btn--navy btn--lg">Back to home</Link>
      </section>
    </div>
  );
}
