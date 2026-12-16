import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { BrandLogo } from '../components/ui/BrandLogo';
import { CanvasBackdrop } from '../components/ui/CanvasBackdrop';

export function NotFoundPage() {
  return (
    <div className="cf-canvas-bg relative flex min-h-dvh flex-col items-center justify-center px-4 text-center text-[#0F1E3D]">
      <CanvasBackdrop />
      <BrandLogo size="md" showWoxsen />
      <div className="cf-card mt-8 max-w-md rounded-3xl p-8">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-blue-200 bg-blue-50 text-blue-600">
          <Compass className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="mt-4 font-mono text-xs font-bold text-blue-600">ERROR 404</p>
        <h1 className="mt-1 text-2xl font-extrabold text-[#0F1E3D]">Page not found</h1>
        <p className="mt-2 text-sm text-slate-600">
          The CampusFlow route you requested does not exist or requires another role portal.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Return Home
          </Link>
          <Link
            to="/login"
            className="rounded-full border border-blue-200 bg-white px-5 py-2.5 text-xs font-semibold text-[#0F1E3D] hover:bg-blue-50"
          >
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
