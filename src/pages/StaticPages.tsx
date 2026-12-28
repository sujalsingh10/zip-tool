import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useSeoMeta } from '../lib/router';

export function AboutPage() {
  useSeoMeta({
    title: 'About FileSizeTools – Private Browser File Utilities',
    description:
      'Learn how FileSizeTools helps applicants, students, and professionals resize and compress images, signatures, passport photos, and PDFs privately.',
    canonicalPath: '/about',
  });

  return (
    <div className="mx-auto max-w-3xl px-4 pb-16 pt-12 sm:px-6">
      <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-4xl">
        About FileSizeTools
      </h1>
      <div className="mt-6 space-y-5 text-base leading-relaxed text-slate-700 dark:text-slate-300">
        <p>
          FileSizeTools was built to solve a simple, frustrating problem: online portals—from government applications and visa systems to university admissions and job boards—enforce strict file-size and pixel-dimension limits that standard photo editors make tedious to hit.
        </p>
        <p>
          Every core utility on FileSizeTools executes directly inside your browser using native Canvas rendering, PDF.js, pdf-lib, and JSZip. That means sensitive identity photos, signatures, transcripts, and certificates never need to be uploaded to third-party storage servers.
        </p>
        <h2 className="pt-4 font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
          What makes our tools dependable
        </h2>
        <ul className="list-disc space-y-2 pl-5 text-sm sm:text-base">
          <li>Real byte-level verification before claiming a file fits under your target KB.</li>
          <li>Honest feedback whenever a requested size cannot be achieved without hurting legibility.</li>
          <li>Clear, dedicated workflows for passport photos, paper signatures, PDFs, and multi-file batches.</li>
          <li>No mandatory signups, watermarks, or fake countdown timers.</li>
        </ul>
      </div>
    </div>
  );
}

export function ContactPage() {
  useSeoMeta({
    title: 'Contact FileSizeTools – Feedback & Feature Requests',
    description: 'Send feedback, bug reports, or tool requests to the FileSizeTools team.',
    canonicalPath: '/contact',
  });

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Bug Report');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError('Please enter your name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (message.trim().length < 10) {
      setError('Please include a brief message (at least 10 characters).');
      return;
    }
    setSubmitted(true);
  };

  return (
    <div className="mx-auto max-w-2xl px-4 pb-16 pt-12 sm:px-6">
      <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-4xl">
        Contact Us
      </h1>
      <p className="mt-3 text-base text-slate-600 dark:text-slate-400">
        Have a suggestion for a new preset size, spotted an issue with a tool, or want to inquire about future business tools? Leave a note below.
      </p>

      {submitted ? (
        <div className="mt-8 rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/35 dark:text-emerald-200">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">Message validated locally</p>
              <p className="mt-1 text-sm opacity-90">
                Thank you, {name}. Note that this static deployment does not send external emails automatically; connect a form endpoint or backend route when deploying to production to receive submissions by email.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setName('');
                  setEmail('');
                  setMessage('');
                }}
                className="mt-4 text-sm font-medium underline"
              >
                Send another message
              </button>
            </div>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="c-name" className="block text-sm font-medium text-slate-800 dark:text-slate-200">
                Name
              </label>
              <input
                id="c-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label htmlFor="c-email" className="block text-sm font-medium text-slate-800 dark:text-slate-200">
                Email
              </label>
              <input
                id="c-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>

          <div>
            <label htmlFor="c-topic" className="block text-sm font-medium text-slate-800 dark:text-slate-200">
              Topic
            </label>
            <select
              id="c-topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              <option>Bug Report</option>
              <option>Feature Request</option>
              <option>Preset Size Request</option>
              <option>General Inquiry</option>
            </select>
          </div>

          <div>
            <label htmlFor="c-msg" className="block text-sm font-medium text-slate-800 dark:text-slate-200">
              Message
            </label>
            <textarea
              id="c-msg"
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          {error && (
            <p role="alert" className="text-sm font-medium text-rose-700 dark:text-rose-400">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="inline-flex min-h-[44px] items-center rounded-lg bg-blue-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            Submit Message
          </button>
        </form>
      )}
    </div>
  );
}

export function PrivacyPolicyPage() {
  useSeoMeta({
    title: 'Privacy Policy | FileSizeTools',
    description: 'Read how FileSizeTools handles your files locally in your browser without uploading personal documents to servers.',
    canonicalPath: '/privacy-policy',
  });

  return (
    <div className="mx-auto max-w-3xl px-4 pb-16 pt-12 sm:px-6">
      <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-4xl">
        Privacy Policy
      </h1>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Last updated: December 2026</p>

      <div className="mt-8 space-y-6 text-sm leading-relaxed text-slate-700 dark:text-slate-300 sm:text-base">
        <section>
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
            1. Local Browser Processing
          </h2>
          <p className="mt-2">
            All image compression, resizing, passport photo editing, signature cleanup, PDF compression, PDF conversion, and batch ZIP operations on FileSizeTools are executed locally inside your web browser. Your files are not transmitted to, stored on, or inspected by our servers.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
            2. Personal Documents &amp; Advertising
          </h2>
          <p className="mt-2">
            We never sell, analyze, or use uploaded photographs, signatures, or PDF documents for advertising, profiling, or analytics. When you close or refresh your browser tab, temporary in-memory object URLs created for previews and downloads are automatically released.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
            3. Browser Preferences
          </h2>
          <p className="mt-2">
            We store your light/dark appearance preference locally in your browser&apos;s <code className="font-mono text-xs">localStorage</code> under the key <code className="font-mono text-xs">fst-theme</code> so the site remembers your theme between visits.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
            4. Future Server Features &amp; Disclosures
          </h2>
          <p className="mt-2">
            If any future optional feature requires server-side processing, it will be clearly labeled prior to uploading any file, accompanied by explicit retention limits.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
            5. Advertising Placements
          </h2>
          <p className="mt-2">
            FileSizeTools reserves non-intrusive ad placement areas to support free access. No third-party ad scripts are active in this version. Before enabling Google AdSense or similar networks, this policy will be updated to list applicable cookies and opt-out controls.
          </p>
        </section>
      </div>
    </div>
  );
}

export function TermsPage() {
  useSeoMeta({
    title: 'Terms of Service | FileSizeTools',
    description: 'Terms and conditions for using FileSizeTools free online image, signature, passport photo, and PDF utilities.',
    canonicalPath: '/terms-of-service',
  });

  return (
    <div className="mx-auto max-w-3xl px-4 pb-16 pt-12 sm:px-6">
      <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-4xl">
        Terms of Service
      </h1>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Last updated: December 2026</p>

      <div className="mt-8 space-y-6 text-sm leading-relaxed text-slate-700 dark:text-slate-300 sm:text-base">
        <section>
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
            1. Use of the Service
          </h2>
          <p className="mt-2">
            FileSizeTools provides free online file compression, resizing, conversion, and document preparation utilities on an &ldquo;as is&rdquo; basis. You remain responsible for keeping copies of your original files and verifying that every processed output meets the requirements of your target portal or institution.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
            2. User Content Responsibility
          </h2>
          <p className="mt-2">
            You represent that you hold the necessary rights to process any image or document you open in FileSizeTools. Do not use these tools to alter official identity documents fraudulently or misrepresent information.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
            3. Verification &amp; Official Requirements
          </h2>
          <p className="mt-2">
            While we verify the exact byte count and pixel dimensions of exported files, government agencies, exam boards, and employers may change their rules at any time. Always confirm final acceptance requirements directly with the receiving organization.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
            4. Limitation of Liability
          </h2>
          <p className="mt-2">
            To the fullest extent permitted by law, FileSizeTools is not liable for indirect damages, missed application deadlines, or rejected uploads arising from the use of processed files.
          </p>
        </section>
      </div>
    </div>
  );
}
