import Link from "next/link";
import { ArrowLeft, SearchX } from "lucide-react";

export default function NotFound() {
  return (
    <main className="auth">
      <div className="card center not-found-card">
        <div className="empty-icon">
          <SearchX size={30} />
        </div>

        <span className="eyebrow">ERROR 404</span>

        <h1>Page not found</h1>

        <p className="muted">
          Looks like this page doesn't exist, or you don't have
          permission to access it.
        </p>

        <Link href="/lists" className="button primary wide">
          <ArrowLeft size={17} />
          Back to my lists
        </Link>

        <Link href="/" className="not-found-home">
          Return to homepage
        </Link>
      </div>
    </main>
  );
}