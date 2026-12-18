import Link from "next/link";

export default function NotFound() {
  return (
    <main className="auth">
      <div className="card center">
        <h1>Not found</h1>
        <p className="muted">This page doesn&apos;t exist, or it belongs to another account.</p>
        <Link className="button primary" href="/lists">Back to my lists</Link>
      </div>
    </main>
  );
}
