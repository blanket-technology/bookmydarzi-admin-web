import { Link } from "react-router-dom";
import { FileQuestion } from "lucide-react";

// Safety-net catch-all. ProtectedRoute already fails closed on any path not
// in ROUTE_PERMISSION_MAP (redirects to the role's default route before
// this ever renders), so this specifically covers the narrower gap: a path
// that IS permitted but has no matching <Route> element - a stale link, a
// removed/renamed route, or a future routing mistake - which previously
// rendered a blank page inside the authenticated Layout shell with zero
// explanation.
export default function NotFoundPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
      <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center mb-4">
        <FileQuestion size={28} className="text-gray-400" />
      </div>
      <h1 className="text-xl font-bold text-gray-800">Page not found</h1>
      <p className="text-sm text-gray-500 mt-1.5 max-w-sm">
        The page you're looking for doesn't exist or may have moved.
      </p>
      <Link
        to="/dashboard"
        className="mt-5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold transition-colors"
      >
        Back to Dashboard
      </Link>
    </div>
  );
}
