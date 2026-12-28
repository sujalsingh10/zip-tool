import { useEffect, useState, useCallback } from 'react';

export interface SeoMeta {
  title: string;
  description: string;
  canonicalPath: string;
  faqs?: Array<{ question: string; answer: string }>;
  breadcrumbs?: Array<{ name: string; path: string }>;
  isTool?: boolean;
  toolName?: string;
}

function normalizePath(path: string): string {
  if (!path || path === '/') return '/';
  const cleaned = path.split('?')[0].split('#')[0];
  return cleaned.length > 1 && cleaned.endsWith('/') ? cleaned.slice(0, -1) : cleaned;
}

export function useRouter() {
  const [pathname, setPathname] = useState<string>(() => normalizePath(window.location.pathname));

  useEffect(() => {
    const onPopState = () => {
      setPathname(normalizePath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((to: string) => {
    const target = normalizePath(to);
    if (target !== normalizePath(window.location.pathname)) {
      window.history.pushState({}, '', target);
    }
    setPathname(target);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  return { pathname, navigate };
}

function setMetaTag(selector: string, attribute: 'content' | 'href', value: string, createAttrs?: Record<string, string>) {
  let el = document.head.querySelector(selector);
  if (!el && createAttrs) {
    el = document.createElement(createAttrs.tag || 'meta');
    Object.entries(createAttrs).forEach(([k, v]) => {
      if (k !== 'tag') el!.setAttribute(k, v);
    });
    document.head.appendChild(el);
  }
  if (el) {
    el.setAttribute(attribute, value);
  }
}

export function useSeoMeta(meta: SeoMeta) {
  useEffect(() => {
    document.title = meta.title;
    const origin = window.location.origin;
    const fullUrl = `${origin}${meta.canonicalPath}`;

    setMetaTag('meta[name="description"]', 'content', meta.description, {
      tag: 'meta',
      name: 'description',
    });
    setMetaTag('meta[property="og:title"]', 'content', meta.title, {
      tag: 'meta',
      property: 'og:title',
    });
    setMetaTag('meta[property="og:description"]', 'content', meta.description, {
      tag: 'meta',
      property: 'og:description',
    });
    setMetaTag('meta[property="og:url"]', 'content', fullUrl, {
      tag: 'meta',
      property: 'og:url',
    });
    setMetaTag('meta[name="twitter:title"]', 'content', meta.title, {
      tag: 'meta',
      name: 'twitter:title',
    });
    setMetaTag('meta[name="twitter:description"]', 'content', meta.description, {
      tag: 'meta',
      name: 'twitter:description',
    });
    setMetaTag('link[rel="canonical"]', 'href', fullUrl, {
      tag: 'link',
      rel: 'canonical',
    });

    const graph: Record<string, unknown>[] = [];

    if (meta.isTool) {
      graph.push({
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: meta.toolName || meta.title,
        url: fullUrl,
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'All',
        description: meta.description,
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
        },
      });
    } else {
      graph.push({
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: 'FileSizeTools',
        url: origin,
        description: meta.description,
      });
    }

    if (meta.faqs && meta.faqs.length > 0) {
      graph.push({
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: meta.faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer,
          },
        })),
      });
    }

    if (meta.breadcrumbs && meta.breadcrumbs.length > 0) {
      graph.push({
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: meta.breadcrumbs.map((bc, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: bc.name,
          item: `${origin}${bc.path}`,
        })),
      });
    }

    let ldEl = document.getElementById('route-jsonld');
    if (!ldEl) {
      ldEl = document.createElement('script');
      ldEl.setAttribute('type', 'application/ld+json');
      ldEl.id = 'route-jsonld';
      document.head.appendChild(ldEl);
    }
    ldEl.textContent = JSON.stringify(graph.length === 1 ? graph[0] : { '@context': 'https://schema.org', '@graph': graph });
  }, [meta.title, meta.description, meta.canonicalPath, meta.isTool, meta.toolName, meta.faqs, meta.breadcrumbs]);
}
