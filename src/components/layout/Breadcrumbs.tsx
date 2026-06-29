import { Link, useLocation } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';
import { navSections } from './navConfig';

// Single source of truth for nav labels; supplemented with routes that aren't
// in the sidebar (status pages, account screens reached via menus/banners).
const labelByPath: Record<string, string> = {
  ...Object.fromEntries(
    navSections.flatMap((s) => s.items.map((i) => [i.to.replace(/^\//, ''), i.label])),
  ),
  '': 'Dashboard',
  subscription: 'Subscription',
  branding: 'Branding',
  upgrade: 'Upgrade',
  '403': 'Forbidden',
};

function labelFor(segment: string): string {
  return (
    labelByPath[segment] ??
    segment.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
  );
}

/**
 * Route breadcrumb: always leads with Dashboard (home), then the current
 * section. Most routes are one level deep, so this is "Home / Section".
 */
export function Breadcrumbs() {
  const { pathname } = useLocation();
  const segments = pathname.split('/').filter(Boolean);

  // On the home dashboard a lone "Dashboard" crumb is redundant — skip it.
  if (segments.length === 0) return null;

  return (
    <nav aria-label="Breadcrumb" className="mb-4">
      <ol className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <li>
          <Link
            to="/"
            className="flex items-center gap-1.5 transition-colors hover:text-foreground"
          >
            <Home className="h-3.5 w-3.5" />
            <span>Dashboard</span>
          </Link>
        </li>

        {segments.map((segment, i) => {
          const to = '/' + segments.slice(0, i + 1).join('/');
          const isLast = i === segments.length - 1;
          return (
            <li key={to} className="flex items-center gap-1.5">
              <ChevronRight className="h-3.5 w-3.5 opacity-50" />
              {isLast ? (
                <span className="font-medium text-foreground">{labelFor(segment)}</span>
              ) : (
                <Link to={to} className="transition-colors hover:text-foreground">
                  {labelFor(segment)}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
