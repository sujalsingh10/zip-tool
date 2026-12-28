import { useState, useCallback } from 'react';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { DirectoryPage } from './pages/DirectoryPage';
import { ToolPage } from './pages/ToolPage';
import { AboutPage, ContactPage, PrivacyPolicyPage, TermsPage } from './pages/StaticPages';
import { getToolByPath } from './data/tools';
import { isImageFile, isPdfFile } from './lib/format';
import { useRouter } from './lib/router';

export default function App() {
  const { pathname, navigate } = useRouter();
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [pendingFiles, setPendingFiles] = useState<File[] | null>(null);

  const handleConsumePending = useCallback(() => {
    setPendingFile(null);
    setPendingFiles(null);
  }, []);

  const handleQuickDropFiles = useCallback(
    (files: File[]) => {
      if (files.length === 0) return;
      const pdfs = files.filter(isPdfFile);
      const images = files.filter(isImageFile);

      if (pdfs.length === 1 && images.length === 0) {
        setPendingFiles(null);
        setPendingFile(pdfs[0]);
        navigate('/pdf-compressor');
      } else if (pdfs.length > 1 && images.length === 0) {
        setPendingFile(null);
        setPendingFiles(pdfs);
        navigate('/merge-pdf');
      } else if (images.length === 1) {
        setPendingFiles(null);
        setPendingFile(images[0]);
        navigate('/image-compressor');
      } else if (images.length > 1) {
        setPendingFile(null);
        setPendingFiles(images);
        navigate('/batch-compress');
      }
    },
    [navigate]
  );

  const renderRoute = () => {
    if (pathname === '/') {
      return <HomePage onNavigate={navigate} onQuickDropFiles={handleQuickDropFiles} />;
    }
    if (pathname === '/tools') {
      return <DirectoryPage mode="all" onNavigate={navigate} />;
    }
    if (pathname === '/image-tools') {
      return <DirectoryPage mode="image" onNavigate={navigate} />;
    }
    if (pathname === '/pdf-tools') {
      return <DirectoryPage mode="pdf" onNavigate={navigate} />;
    }
    if (pathname === '/about') {
      return <AboutPage />;
    }
    if (pathname === '/contact') {
      return <ContactPage />;
    }
    if (pathname === '/privacy-policy') {
      return <PrivacyPolicyPage />;
    }
    if (pathname === '/terms-of-service') {
      return <TermsPage />;
    }

    const tool = getToolByPath(pathname);
    if (tool) {
      return (
        <ToolPage
          key={tool.path}
          tool={tool}
          onNavigate={navigate}
          pendingFile={pendingFile}
          pendingFiles={pendingFiles}
          onConsumePending={handleConsumePending}
        />
      );
    }

    // Friendly 404 fallback
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="font-display text-4xl font-bold text-slate-900 dark:text-slate-100">Page not found</h1>
        <p className="mt-3 text-slate-600 dark:text-slate-400">
          We couldn&apos;t find a tool at <code className="font-mono text-sm">{pathname}</code>.
        </p>
        <button
          type="button"
          onClick={() => navigate('/tools')}
          className="mt-6 inline-flex min-h-[44px] items-center rounded-lg bg-blue-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 dark:bg-blue-600"
        >
          Browse All Tools
        </button>
      </div>
    );
  };

  return (
    <Layout pathname={pathname} onNavigate={navigate}>
      {renderRoute()}
    </Layout>
  );
}
