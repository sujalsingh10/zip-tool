import { ReactNode, useState, useEffect } from 'react';
import { Moon, Sun, Menu, X } from 'lucide-react';

interface LayoutProps {
  pathname: string;
  onNavigate: (path: string) => void;
  children: ReactNode;
}

const NAV_LINKS = [
  { label: 'Tools', path: '/tools' },
  { label: 'Image Tools', path: '/image-tools' },
  { label: 'PDF Tools', path: '/pdf-tools' },
  { label: 'About', path: '/about' },
  { label: 'Contact', path: '/contact' },
];

export function Layout({ pathname, onNavigate, children }: LayoutProps) {
  const [dark, setDark] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : false
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle('dark', next);
    try {
      localStorage.setItem('fst-theme', next ? 'dark' : 'light');
    } catch {
      // Ignore storage restrictions
    }
  };

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-xs dark:border-slate-800 dark:bg-slate-950/95">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Single wordmark */}
          <a
            href="/"
            onClick={(e) => handleLinkClick(e, '/')}
            className="font-display shrink-0 whitespace-nowrap text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100"
          >
            FileSizeTools
          </a>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav aria-label="Primary navigation" className="hidden items-center gap-6 md:flex">
            {NAV_LINKS.map((link) => {
              const active = pathname === link.path;
              return (
                <a
                  key={link.path}
                  href={link.path}
                  onClick={(e) => handleLinkClick(e, link.path)}
                  className={`shrink-0 whitespace-nowrap text-sm font-medium underline-offset-8 transition-colors ${
                    active
                      ? 'text-blue-700 underline dark:text-blue-400'
                      : 'text-slate-600 hover:text-slate-900 hover:underline dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  {link.label}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Theme toggle (plus mobile menu button on small screens) */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {dark ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 md:hidden"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" aria-hidden="true" /> : <Menu className="h-4 w-4" aria-hidden="true" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="border-t border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-950 md:hidden"
          >
            <div className="flex flex-col space-y-1">
              {NAV_LINKS.map((link) => {
                const active = pathname === link.path;
                return (
                  <a
                    key={link.path}
                    href={link.path}
                    onClick={(e) => handleLinkClick(e, link.path)}
                    className={`rounded-lg px-3 py-2.5 text-sm font-medium ${
                      active
                        ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-400'
                        : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-900'
                    }`}
                  >
                    {link.label}
                  </a>
                );
              })}
            </div>
          </nav>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="mt-20 border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-3">
              <a
                href="/"
                onClick={(e) => handleLinkClick(e, '/')}
                className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100"
              >
                FileSizeTools
              </a>
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Free browser-based tools to resize, compress, and convert images, signatures, passport photos, and PDFs to exact KB targets.
              </p>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Image &amp; ID Tools</h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
                <li>
                  <a href="/image-compressor" onClick={(e) => handleLinkClick(e, '/image-compressor')} className="hover:text-blue-700 dark:hover:text-blue-400">
                    Image Compressor
                  </a>
                </li>
                <li>
                  <a href="/compress-image-to-20kb" onClick={(e) => handleLinkClick(e, '/compress-image-to-20kb')} className="hover:text-blue-700 dark:hover:text-blue-400">
                    Compress Image to 20KB
                  </a>
                </li>
                <li>
                  <a href="/compress-image-to-50kb" onClick={(e) => handleLinkClick(e, '/compress-image-to-50kb')} className="hover:text-blue-700 dark:hover:text-blue-400">
                    Compress Image to 50KB
                  </a>
                </li>
                <li>
                  <a href="/passport-photo-resizer" onClick={(e) => handleLinkClick(e, '/passport-photo-resizer')} className="hover:text-blue-700 dark:hover:text-blue-400">
                    Passport Photo Maker
                  </a>
                </li>
                <li>
                  <a href="/signature-resizer" onClick={(e) => handleLinkClick(e, '/signature-resizer')} className="hover:text-blue-700 dark:hover:text-blue-400">
                    Signature Resizer
                  </a>
                </li>
                <li>
                  <a href="/batch-compress" onClick={(e) => handleLinkClick(e, '/batch-compress')} className="hover:text-blue-700 dark:hover:text-blue-400">
                    Batch Image Compressor
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">PDF Tools</h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
                <li>
                  <a href="/pdf-compressor" onClick={(e) => handleLinkClick(e, '/pdf-compressor')} className="hover:text-blue-700 dark:hover:text-blue-400">
                    PDF Compressor
                  </a>
                </li>
                <li>
                  <a href="/compress-pdf-to-100kb" onClick={(e) => handleLinkClick(e, '/compress-pdf-to-100kb')} className="hover:text-blue-700 dark:hover:text-blue-400">
                    Compress PDF to 100KB
                  </a>
                </li>
                <li>
                  <a href="/jpg-to-pdf" onClick={(e) => handleLinkClick(e, '/jpg-to-pdf')} className="hover:text-blue-700 dark:hover:text-blue-400">
                    JPG to PDF
                  </a>
                </li>
                <li>
                  <a href="/png-to-pdf" onClick={(e) => handleLinkClick(e, '/png-to-pdf')} className="hover:text-blue-700 dark:hover:text-blue-400">
                    PNG to PDF
                  </a>
                </li>
                <li>
                  <a href="/merge-pdf" onClick={(e) => handleLinkClick(e, '/merge-pdf')} className="hover:text-blue-700 dark:hover:text-blue-400">
                    Merge PDF
                  </a>
                </li>
                <li>
                  <a href="/split-pdf" onClick={(e) => handleLinkClick(e, '/split-pdf')} className="hover:text-blue-700 dark:hover:text-blue-400">
                    Split PDF
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Company</h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
                <li>
                  <a href="/about" onClick={(e) => handleLinkClick(e, '/about')} className="hover:text-blue-700 dark:hover:text-blue-400">
                    About
                  </a>
                </li>
                <li>
                  <a href="/contact" onClick={(e) => handleLinkClick(e, '/contact')} className="hover:text-blue-700 dark:hover:text-blue-400">
                    Contact
                  </a>
                </li>
                <li>
                  <a href="/privacy-policy" onClick={(e) => handleLinkClick(e, '/privacy-policy')} className="hover:text-blue-700 dark:hover:text-blue-400">
                    Privacy Policy
                  </a>
                </li>
                <li>
                  <a href="/terms-of-service" onClick={(e) => handleLinkClick(e, '/terms-of-service')} className="hover:text-blue-700 dark:hover:text-blue-400">
                    Terms of Service
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-slate-200 pt-6 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400 sm:flex-row sm:items-center">
            <p>© {new Date().getFullYear()} FileSizeTools. All rights reserved.</p>
            <p>All core image and PDF tools run locally inside your browser.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
