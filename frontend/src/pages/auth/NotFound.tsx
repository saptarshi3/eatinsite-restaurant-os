import { Link } from "react-router-dom";
import { UtensilsCrossed, ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-surface p-6 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-white text-brand-700 shadow-card">
        <UtensilsCrossed className="h-7 w-7" />
      </div>
      <div className="eyebrow mt-5">404</div>
      <h1 className="mt-1 text-2xl font-extrabold tracking-[-0.02em]">Page not found</h1>
      <p className="mt-2 max-w-sm text-sm text-ink-500">
        The page you scanned for does not exist in this demo.
      </p>
      <Link to="/demo" className="btn-primary mt-6">
        <ArrowLeft className="h-4 w-4" /> Back to demo gate
      </Link>
    </div>
  );
}
