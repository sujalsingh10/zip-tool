export type ToolCategory = 'image' | 'pdf' | 'photo' | 'signature';

export type ToolComponentKey =
  | 'image-compressor'
  | 'image-resizer'
  | 'passport-photo'
  | 'signature-resizer'
  | 'pdf-compressor'
  | 'jpg-to-pdf'
  | 'png-to-pdf'
  | 'merge-pdf'
  | 'split-pdf'
  | 'rotate-pdf'
  | 'resize-pdf'
  | 'batch-compress';

export interface ToolDefinition {
  path: string;
  slug: string;
  name: string;
  shortDescription: string;
  category: ToolCategory;
  component: ToolComponentKey;
  seoTitle: string;
  metaDescription: string;
  h1: string;
  intro: string;
  formatNote: string;
  popular?: boolean;
  defaultTargetKB?: number;
  strictExact?: boolean;
  steps: string[];
  faqs: Array<{ question: string; answer: string }>;
  relatedPaths: string[];
  specRows?: Array<{ label: string; value: string }>;
}

export const CATEGORY_INFO: Record<
  ToolCategory,
  { id: ToolCategory; label: string; title: string; description: string; hubPath: string }
> = {
  image: {
    id: 'image',
    label: 'Image Tools',
    title: 'Image Compression & Resizing',
    description: 'Compress JPG, PNG, and WebP images to exact KB targets or resize pixel dimensions locally.',
    hubPath: '/image-tools',
  },
  photo: {
    id: 'photo',
    label: 'Photo Tools',
    title: 'Passport & ID Photo Tools',
    description: 'Frame, crop, recolor backgrounds, and size official passport and visa photos to print standards.',
    hubPath: '/passport-photo-resizer',
  },
  signature: {
    id: 'signature',
    label: 'Signature Tools',
    title: 'Signature Preparation',
    description: 'Trim extra paper margins, brighten backgrounds to pure white, and hit strict 10KB–50KB upload caps.',
    hubPath: '/signature-resizer',
  },
  pdf: {
    id: 'pdf',
    label: 'PDF Tools',
    title: 'PDF Compression & Utilities',
    description: 'Reduce PDF size to exact KB limits, convert images to PDF, merge, split, rotate, and resize pages.',
    hubPath: '/pdf-tools',
  },
};

export const TOOLS: ToolDefinition[] = [
  {
    path: '/image-compressor',
    slug: 'image-compressor',
    name: 'Image Compressor',
    shortDescription: 'Compress JPG, PNG, and WebP images to any target file size in KB with live before-and-after verification.',
    category: 'image',
    component: 'image-compressor',
    seoTitle: 'Image Compressor to Exact KB – Free Online | FileSizeTools',
    metaDescription: 'Compress JPG, JPEG, PNG, and WebP images to 20KB, 50KB, 100KB, 200KB, or a custom KB size directly in your browser. Zero uploads required.',
    h1: 'Image Compressor',
    intro: 'Reduce JPG, PNG, and WebP images to an exact maximum KB size while keeping details sharp. Everything runs inside your browser without uploading files to any server.',
    formatNote: 'JPG, JPEG, PNG, WebP',
    popular: true,
    defaultTargetKB: 100,
    steps: [
      'Drop or choose a JPG, PNG, or WebP file from your device.',
      'Select a preset limit (20KB, 50KB, 100KB, 200KB, 500KB) or type a custom target KB.',
      'Pick your preferred output format and allow optional dimension scaling for very small limits.',
      'Inspect the verified output size and side-by-side preview, then download the compressed file.',
    ],
    faqs: [
      {
        question: 'Are my photos uploaded to a server when I compress them?',
        answer: 'No. Compression uses your browser Canvas API directly on your device. Your image never leaves your computer or phone.',
      },
      {
        question: 'Why does PNG stay large when I choose a small KB target?',
        answer: 'PNG uses lossless compression, so browsers cannot lower JPEG-style quality on PNG files. Switch the output format to JPG or WebP to hit strict KB limits cleanly.',
      },
      {
        question: 'How does FileSizeTools verify the output file size?',
        answer: 'After encoding each candidate file, the tool measures the exact byte length of the generated Blob and compares it to your requested KB ceiling before marking it as met.',
      },
    ],
    relatedPaths: ['/image-to-exact-kb', '/compress-image-to-50kb', '/image-resizer', '/batch-compress'],
  },
  {
    path: '/compress-image-to-20kb',
    slug: 'compress-image-to-20kb',
    name: 'Compress Image to 20KB',
    shortDescription: 'Shrink photos and scanned documents below 20KB for strict government, exam, and portal upload limits.',
    category: 'image',
    component: 'image-compressor',
    seoTitle: 'Compress Image to 20KB Online Free | FileSizeTools',
    metaDescription: 'Compress JPG, PNG, or WebP images under 20KB for online exams, scholarships, and government forms. Verified output size, 100% browser-based.',
    h1: 'Compress Image to 20KB',
    intro: 'Online exam portals and registration forms frequently reject any photograph over 20KB. This preset automatically tunes quality and resolution until your verified output fits strictly under 20KB.',
    formatNote: 'Target: ≤ 20 KB',
    popular: true,
    defaultTargetKB: 20,
    strictExact: true,
    specRows: [
      { label: 'Maximum output limit', value: '20 KB (20,480 bytes)' },
      { label: 'Recommended output format', value: 'JPG' },
      { label: 'Typical resulting width', value: '200 – 450 px depending on detail' },
      { label: 'Best suited for', value: 'Thumbnails, signatures, small ID photos' },
    ],
    steps: [
      'Upload your original JPG, PNG, or WebP photograph.',
      'The target ceiling is pre-set to 20KB with smart downscaling enabled.',
      'Review the compressed preview to confirm faces or text remain legible.',
      'Download the verified ≤ 20KB JPG file for your application portal.',
    ],
    faqs: [
      {
        question: 'Will a high-resolution phone photo look blurry at 20KB?',
        answer: 'A 12MP camera image must be scaled down significantly to fit inside 20KB. Cropping tightly around your subject before compressing dramatically improves final clarity.',
      },
      {
        question: 'Is 20KB measured as 20,480 bytes or 20,000 bytes?',
        answer: 'We measure using standard binary kilobytes (1 KB = 1,024 bytes), matching Windows and most upload validators. If a strict portal uses decimal kilobytes, enter 19 KB as your custom limit.',
      },
      {
        question: 'Can I compress a signature under 20KB with this page?',
        answer: 'Yes, though for signatures on paper we recommend our Signature Resizer, which removes gray shadows and keeps ink strokes crisp against a pure white background.',
      },
    ],
    relatedPaths: ['/resize-signature-to-20kb', '/compress-image-to-50kb', '/passport-photo-resizer', '/image-to-exact-kb'],
  },
  {
    path: '/compress-image-to-50kb',
    slug: 'compress-image-to-50kb',
    name: 'Compress Image to 50KB',
    shortDescription: 'Hit the popular 50KB maximum required for passport uploads, job applications, and university admissions.',
    category: 'image',
    component: 'image-compressor',
    seoTitle: 'Compress Image to 50KB – Exact Size Converter | FileSizeTools',
    metaDescription: 'Reduce JPG, PNG, and WebP photos to under 50KB without losing facial clarity. Ideal for job portals, visas, and exam forms. Free and private.',
    h1: 'Compress Image to 50KB',
    intro: 'Fifty kilobytes is the most common upload ceiling for applicant headshots, ID scans, and academic portals. This tool preserves crisp facial detail while verifying the output stays strictly below 50KB.',
    formatNote: 'Target: ≤ 50 KB',
    popular: true,
    defaultTargetKB: 50,
    strictExact: true,
    specRows: [
      { label: 'Maximum output limit', value: '50 KB (51,200 bytes)' },
      { label: 'Recommended output format', value: 'JPG or WebP' },
      { label: 'Typical resulting width', value: '350 – 800 px' },
      { label: 'Best suited for', value: 'Passport photos, job portals, exam forms' },
    ],
    steps: [
      'Select your photo from your computer or mobile gallery.',
      'Keep the pre-selected 50KB limit or adjust it if your form requires 40KB–49KB.',
      'Use the before-and-after slider to check text and facial sharpness.',
      'Download your verified sub-50KB file.',
    ],
    faqs: [
      {
        question: 'My form asks for a photo between 20KB and 50KB. Will this work?',
        answer: 'Yes. Because our binary search selects the highest quality that still fits under 50KB, most normal portraits land comfortably around 42KB–49KB.',
      },
      {
        question: 'Does converting PNG to JPG help reach 50KB?',
        answer: 'Yes. Screenshots and scanned PNG files shrink dramatically when re-encoded as JPG, letting you keep much sharper resolution inside the 50KB cap.',
      },
    ],
    relatedPaths: ['/compress-image-to-20kb', '/compress-image-to-100kb', '/passport-photo-resizer', '/batch-compress'],
  },
  {
    path: '/compress-image-to-100kb',
    slug: 'compress-image-to-100kb',
    name: 'Compress Image to 100KB',
    shortDescription: 'Balance sharp photo quality with a compact 100KB limit for certificates, IDs, and web uploads.',
    category: 'image',
    component: 'image-compressor',
    seoTitle: 'Compress Image to 100KB Online – Free & Private | FileSizeTools',
    metaDescription: 'Compress JPG, JPEG, PNG, and WebP images to 100KB or less while keeping text readable. Instant local processing with exact size verification.',
    h1: 'Compress Image to 100KB',
    intro: 'At 100KB, documents, ID cards, and full portraits stay highly readable while loading rapidly on upload forms and web pages. Our optimizer finds the highest possible quality under 100KB.',
    formatNote: 'Target: ≤ 100 KB',
    defaultTargetKB: 100,
    strictExact: true,
    specRows: [
      { label: 'Maximum output limit', value: '100 KB (102,400 bytes)' },
      { label: 'Recommended output format', value: 'JPG or WebP' },
      { label: 'Typical resulting width', value: '600 – 1,280 px' },
      { label: 'Best suited for', value: 'ID scans, resumes, web hero thumbnails' },
    ],
    steps: [
      'Drop your image into the uploader above.',
      'Confirm the 100KB target and select JPG (for forms) or WebP (for websites).',
      'Inspect the verified byte size and visual quality in the preview.',
      'Download the final image instantly.',
    ],
    faqs: [
      {
        question: 'Can I keep text readable on a scanned ID card at 100KB?',
        answer: 'Yes. Standard single-page ID cards and certificates typically remain clearly legible at 100KB in JPG format when cropped cleanly to the document edges.',
      },
      {
        question: 'Should I use JPG or WebP for a 100KB upload?',
        answer: 'Choose JPG for government, school, and job application portals since virtually every form accepts it. Choose WebP for websites where modern browser support and sharper compression matter.',
      },
    ],
    relatedPaths: ['/compress-image-to-50kb', '/compress-image-to-200kb', '/compress-pdf-to-100kb', '/jpg-to-pdf'],
  },
  {
    path: '/compress-image-to-200kb',
    slug: 'compress-image-to-200kb',
    name: 'Compress Image to 200KB',
    shortDescription: 'Compress multi-megabyte photos and scanned marksheets cleanly under 200KB without harsh artifacts.',
    category: 'image',
    component: 'image-compressor',
    seoTitle: 'Compress Image to 200KB Online Free | FileSizeTools',
    metaDescription: 'Compress large JPG, PNG, and WebP photos under 200KB with sharp text and colors. Works offline in your browser with real size checks.',
    h1: 'Compress Image to 200KB',
    intro: 'Two hundred kilobytes provides plenty of room for high-resolution academic transcripts, property photos, and product listings while keeping email and form uploads fast.',
    formatNote: 'Target: ≤ 200 KB',
    defaultTargetKB: 200,
    strictExact: true,
    steps: [
      'Upload a photo or scanned document from your device.',
      'Verify the 200KB limit is selected.',
      'Compare original and compressed previews side by side.',
      'Download your optimized file under 200KB.',
    ],
    faqs: [
      {
        question: 'How much smaller will a 4MB smartphone photo get?',
        answer: 'A 4MB photo shrinks by roughly 95% to reach 200KB. Using JPG at balanced dimensions preserves natural skin tones and fine edges far better than leaving it at full 4000px width.',
      },
      {
        question: 'Can I compress multiple images to 200KB at once?',
        answer: 'Yes. Open Batch Compress to drop a whole folder of images, apply a shared 200KB target, and download every file inside one ZIP archive.',
      },
    ],
    relatedPaths: ['/compress-image-to-100kb', '/compress-image-to-500kb', '/compress-pdf-to-200kb', '/batch-compress'],
  },
  {
    path: '/compress-image-to-500kb',
    slug: 'compress-image-to-500kb',
    name: 'Compress Image to 500KB',
    shortDescription: 'Shrink heavy camera images and detailed document scans below 500KB while maintaining near-original sharpness.',
    category: 'image',
    component: 'image-compressor',
    seoTitle: 'Compress Image to 500KB Online Free | FileSizeTools',
    metaDescription: 'Reduce high-resolution JPG, PNG, and WebP images under 500KB while preserving crisp print and screen detail. Free local browser compression.',
    h1: 'Compress Image to 500KB',
    intro: 'Compress large camera photographs and detailed scans to under 500KB—ideal for visa document portals, blog articles, real estate listings, and email attachments.',
    formatNote: 'Target: ≤ 500 KB',
    defaultTargetKB: 500,
    strictExact: true,
    steps: [
      'Upload your high-resolution image file.',
      'Confirm the 500KB limit and output format.',
      'Inspect the final resolution, quality, and reduction percentage.',
      'Download your verified file.',
    ],
    faqs: [
      {
        question: 'Will my image keep its original pixel dimensions at 500KB?',
        answer: 'Our compressor tests quality reduction at your original dimensions first. Only if quality alone cannot reach 500KB does it step down pixel width slightly.',
      },
    ],
    relatedPaths: ['/compress-image-to-200kb', '/image-resizer', '/compress-pdf-to-500kb', '/batch-compress'],
  },
  {
    path: '/image-to-exact-kb',
    slug: 'image-to-exact-kb',
    name: 'Image to Exact KB',
    shortDescription: 'Strict exact-KB targeting with automatic quality search, dimension adjustment, and verified byte checking.',
    category: 'image',
    component: 'image-compressor',
    seoTitle: 'Image to Exact KB – Strict Maximum Size Tool | FileSizeTools',
    metaDescription: 'Compress any image to an exact maximum KB limit with automatic quality and dimension tuning plus verified byte-level output checking.',
    h1: 'Image to Exact KB',
    intro: 'Need an image under an unusual size limit like 15KB, 35KB, 75KB, or 150KB? Enter your exact maximum KB target and let our engine automatically tune encoding quality and resolution.',
    formatNote: 'Custom KB ceiling',
    defaultTargetKB: 40,
    strictExact: true,
    steps: [
      'Upload your JPG, PNG, or WebP file.',
      'Type any custom maximum KB value (for example 15, 35, 75, or 150).',
      'Keep dimension scaling enabled so stubborn images still meet strict caps.',
      'Confirm the verified "Target met" readout before downloading.',
    ],
    faqs: [
      {
        question: 'What happens if my target size is impossible to reach cleanly?',
        answer: 'We never claim a file meets your limit if it does not. When an image cannot shrink below the requested KB without extreme distortion, the tool displays the lowest verified size and explains how to adjust format or dimensions.',
      },
      {
        question: 'Does it check the exact byte count before letting me download?',
        answer: 'Yes. Every output is verified directly from the generated Blob size in bytes before displaying the result status.',
      },
    ],
    relatedPaths: ['/image-compressor', '/compress-image-to-20kb', '/signature-resizer', '/image-resizer'],
  },
  {
    path: '/image-resizer',
    slug: 'image-resizer',
    name: 'Image Resizer',
    shortDescription: 'Resize images to exact pixel width and height, scale by percentage, and convert between JPG, PNG, and WebP.',
    category: 'image',
    component: 'image-resizer',
    seoTitle: 'Image Resizer – Custom Width, Height & Format | FileSizeTools',
    metaDescription: 'Resize images by exact pixels or percentage with aspect ratio lock. Export as JPG, PNG, or WebP instantly in your browser.',
    h1: 'Image Resizer',
    intro: 'Change image dimensions accurately using custom pixel values or a quick percentage slider, lock or unlock aspect ratio, and save as JPG, PNG, or WebP.',
    formatNote: 'Custom px or %',
    popular: true,
    steps: [
      'Upload a JPG, PNG, or WebP image.',
      'Choose pixel dimensions (width × height) or resize by percentage.',
      'Keep aspect ratio locked to avoid stretching, or unlock for exact dimensions.',
      'Pick JPG, PNG, or WebP format and download the resized file.',
    ],
    faqs: [
      {
        question: 'How do I avoid stretching or squishing my photo?',
        answer: 'Leave "Lock aspect ratio" enabled. Whenever you edit width, height updates automatically in the exact same proportion.',
      },
      {
        question: 'What happens to transparent areas if I convert PNG to JPG?',
        answer: 'Because JPG does not support transparency, transparent pixels are filled cleanly with a solid white background during export.',
      },
    ],
    relatedPaths: ['/image-compressor', '/passport-photo-resizer', '/signature-resizer', '/batch-compress'],
  },
  {
    path: '/passport-photo-resizer',
    slug: 'passport-photo-resizer',
    name: 'Passport Photo Maker',
    shortDescription: 'Crop and position faces to US, India, UK, EU, and visa dimensions with background color controls and KB targeting.',
    category: 'photo',
    component: 'passport-photo',
    seoTitle: 'Passport Photo Maker & Resizer Online | FileSizeTools',
    metaDescription: 'Create passport and visa photos in official dimensions (2×2 in, 35×45 mm, custom). Crop faces, adjust background color, and compress to target KB.',
    h1: 'Passport Photo Maker',
    intro: 'Frame your portrait to official passport, visa, and ID card dimensions. Position the face using the centering guide, replace light backgrounds with white or blue, and optionally cap the output file size in KB.',
    formatNote: 'US · UK · EU · India · Custom',
    popular: true,
    specRows: [
      { label: 'US Passport / Visa', value: '2 × 2 in (600 × 600 px @ 300 DPI)' },
      { label: 'UK / EU / Schengen', value: '35 × 45 mm (413 × 531 px @ 300 DPI)' },
      { label: 'India Passport / PAN', value: '35 × 45 mm (413 × 531 px) or 2 × 2 in' },
      { label: 'Canada Visa', value: '35 × 45 mm (413 × 531 px @ 300 DPI)' },
    ],
    steps: [
      'Upload a clear, front-facing portrait taken in even lighting.',
      'Select a country dimension preset or enter custom pixel dimensions.',
      'Zoom and drag the positioning controls so your head sits comfortably inside the guide oval.',
      'Optionally enable edge background color replacement (white, off-white, or light blue) and set a maximum KB size.',
      'Download your finished passport photo.',
    ],
    faqs: [
      {
        question: 'Does background replacement work on busy outdoor photos?',
        answer: 'The browser-based background tool uses edge-connected color matching, which works best on plain light walls, doors, or studio backdrops. Busy outdoor scenes may leave edges behind and should be retaken against a neutral wall.',
      },
      {
        question: 'How should my face be framed for official passport approval?',
        answer: 'Keep a neutral expression, look straight at the camera, ensure both ears and shoulders are visible, and leave a small gap between the top of your hair and the upper border.',
      },
      {
        question: 'Can I limit my passport photo file size to 50KB at the same time?',
        answer: 'Yes. Enter a target KB limit in the output settings before exporting to get exact dimensions and a verified file size in one step.',
      },
    ],
    relatedPaths: ['/compress-image-to-50kb', '/signature-resizer', '/image-resizer', '/compress-image-to-20kb'],
  },
  {
    path: '/signature-resizer',
    slug: 'signature-resizer',
    name: 'Signature Resizer',
    shortDescription: 'Auto-crop empty margins, brighten paper backgrounds to pure white, resize to exact pixels, and compress to 10–100KB.',
    category: 'signature',
    component: 'signature-resizer',
    seoTitle: 'Signature Resizer – White Background & Exact KB | FileSizeTools',
    metaDescription: 'Crop, clean gray shadows to pure white, resize dimensions, and compress signatures to 10KB, 20KB, 50KB, or 100KB directly in your browser.',
    h1: 'Signature Resizer',
    intro: 'Turn a quick phone photo of your ink signature into a clean, portal-ready scan. Automatically trim wasted whitespace, brighten gray paper backgrounds to pure white, and verify exact KB output limits.',
    formatNote: '10KB · 20KB · 50KB · 100KB',
    popular: true,
    defaultTargetKB: 20,
    steps: [
      'Upload a photo or scan of your signature on plain paper.',
      'Enable auto-trim to crop empty margins and adjust manual crop sliders if shadows appear near edges.',
      'Turn on white-background cleanup and tune the threshold slider until paper becomes pure white while ink remains crisp.',
      'Set your required pixel dimensions (e.g. 140×60 or 300×100) and target KB preset, then download.',
    ],
    faqs: [
      {
        question: 'How do I remove gray shadows from a phone photo of my signature?',
        answer: 'Keep "Clean white background" checked and drag the brightness threshold slider slowly to the left (lower value) until the gray background snaps to pure white without fading your ink strokes.',
      },
      {
        question: 'Should I choose black or blue ink output?',
        answer: 'Check your application instructions. Many exam and banking portals specifically require black ink on a pure white background, while keeping original color works well for general PDFs.',
      },
    ],
    relatedPaths: ['/resize-signature-to-20kb', '/passport-photo-resizer', '/compress-image-to-20kb', '/image-resizer'],
  },
  {
    path: '/resize-signature-to-20kb',
    slug: 'resize-signature-to-20kb',
    name: 'Resize Signature to 20KB',
    shortDescription: 'Clean up your scanned signature and export a crisp white-background JPG strictly under 20KB.',
    category: 'signature',
    component: 'signature-resizer',
    seoTitle: 'Resize Signature to 20KB Online – White Background | FileSizeTools',
    metaDescription: 'Resize and compress your signature to 20KB or less with pure white background cleanup and auto-cropping. Free for exams and online forms.',
    h1: 'Resize Signature to 20KB',
    intro: 'Online exams and banking applications commonly ask for signatures between 10KB and 20KB. This page pre-configures white-background cleanup, smart auto-cropping, and a verified 20KB limit.',
    formatNote: 'Target: ≤ 20 KB',
    defaultTargetKB: 20,
    specRows: [
      { label: 'Target file size', value: '≤ 20 KB (often fits in 6–18 KB)' },
      { label: 'Common form size', value: '140 × 60 px or 200 × 80 px' },
      { label: 'Background color', value: 'Pure white (#FFFFFF)' },
      { label: 'Output format', value: 'JPG' },
    ],
    steps: [
      'Upload your signature photograph.',
      'Adjust the white-background threshold slider so paper lines and shadows vanish.',
      'Verify your dimensions match the portal requirement.',
      'Download the verified ≤ 20KB signature file.',
    ],
    faqs: [
      {
        question: 'What if the portal demands a minimum size of 10KB as well as a 20KB max?',
        answer: 'Increase output dimensions slightly (for example from 140×60px to 320×120px) and keep quality near the top of the 20KB limit so the final JPG sits comfortably between 10KB and 20KB.',
      },
    ],
    relatedPaths: ['/signature-resizer', '/compress-image-to-20kb', '/passport-photo-resizer', '/image-to-exact-kb'],
  },
  {
    path: '/pdf-compressor',
    slug: 'pdf-compressor',
    name: 'PDF Compressor',
    shortDescription: 'Compress PDF files to 100KB, 200KB, 500KB, 1MB, or custom KB limits directly in your browser.',
    category: 'pdf',
    component: 'pdf-compressor',
    seoTitle: 'PDF Compressor to Exact KB – Free Online | FileSizeTools',
    metaDescription: 'Compress PDF files to 100KB, 200KB, 500KB, 1MB, or a custom KB size directly in your browser. Private processing with verified output size.',
    h1: 'PDF Compressor',
    intro: 'Reduce oversized PDF documents to meet strict upload ceilings. Our engine attempts lossless metadata cleanup first and, when needed, optimizes rendered page images to reach your exact target KB.',
    formatNote: '100KB · 200KB · 500KB · 1MB',
    popular: true,
    defaultTargetKB: 200,
    steps: [
      'Upload a PDF document (unencrypted PDFs work entirely locally).',
      'Pick a preset size (100KB, 200KB, 500KB, 1MB) or enter a custom target in KB.',
      'Click Compress PDF and monitor real page-by-page progress.',
      'Verify the actual output size and download your smaller PDF.',
    ],
    faqs: [
      {
        question: 'Does compressing a PDF flatten selectable text?',
        answer: 'If lossless metadata cleanup already hits your target, selectable text stays untouched. When a much smaller KB target is required, pages are rendered as optimized images so the file can physically shrink down to your limit.',
      },
      {
        question: 'Why did my 20-page PDF fail to compress under 100KB?',
        answer: 'Twenty full pages need roughly 5KB per page to fit under 100KB, which makes small text unreadable. Split the PDF to keep only required pages or select a larger target like 500KB or 1MB.',
      },
    ],
    relatedPaths: ['/compress-pdf-to-100kb', '/compress-pdf-to-200kb', '/split-pdf', '/merge-pdf'],
  },
  {
    path: '/compress-pdf-to-100kb',
    slug: 'compress-pdf-to-100kb',
    name: 'Compress PDF to 100KB',
    shortDescription: 'Reduce single-page certificates, resumes, and ID scans strictly under 100KB.',
    category: 'pdf',
    component: 'pdf-compressor',
    seoTitle: 'Compress PDF to 100KB Online Free | FileSizeTools',
    metaDescription: 'Compress single-page or short PDF documents to 100KB or less locally in your browser. Verified file size, no server uploads.',
    h1: 'Compress PDF to 100KB',
    intro: 'Many scholarship, visa, and university application forms cap individual PDF attachments at 100KB. Use this pre-configured tool to shrink resumes, certificates, and single-page scans cleanly.',
    formatNote: 'Target: ≤ 100 KB',
    popular: true,
    defaultTargetKB: 100,
    steps: [
      'Drop your PDF document into the uploader.',
      'Keep the pre-set 100KB limit.',
      'Click Compress PDF and wait for page optimization and byte verification.',
      'Open the downloaded file to double-check readability before submitting.',
    ],
    faqs: [
      {
        question: 'Which PDFs compress cleanly to 100KB?',
        answer: 'Single-page documents (resumes, certificates, receipts, or ID cards) work best at 100KB. Multi-page scans with dense photos typically need 200KB–500KB to stay crisp.',
      },
    ],
    relatedPaths: ['/compress-pdf-to-200kb', '/pdf-compressor', '/compress-image-to-100kb', '/split-pdf'],
  },
  {
    path: '/compress-pdf-to-200kb',
    slug: 'compress-pdf-to-200kb',
    name: 'Compress PDF to 200KB',
    shortDescription: 'Optimize multi-page forms, statements, and scanned certificates under 200KB.',
    category: 'pdf',
    component: 'pdf-compressor',
    seoTitle: 'Compress PDF to 200KB Online Free | FileSizeTools',
    metaDescription: 'Reduce PDF documents below 200KB while keeping text clear and legible. Runs securely inside your browser with verified output size.',
    h1: 'Compress PDF to 200KB',
    intro: 'Two hundred kilobytes is the standard target for short multi-page PDF uploads, mark sheets, and official letters. Automatically balance page resolution and quality without sending documents to an external server.',
    formatNote: 'Target: ≤ 200 KB',
    defaultTargetKB: 200,
    steps: [
      'Upload your PDF document.',
      'Confirm the 200KB target limit.',
      'Run compression and verify the exact final KB size.',
      'Download your compressed document.',
    ],
    faqs: [
      {
        question: 'Are my confidential PDF documents safe here?',
        answer: 'Yes. PDFs are parsed, rendered, and rebuilt exclusively inside your browser tab. No document bytes are sent to external servers.',
      },
    ],
    relatedPaths: ['/compress-pdf-to-100kb', '/compress-pdf-to-500kb', '/pdf-compressor', '/merge-pdf'],
  },
  {
    path: '/compress-pdf-to-500kb',
    slug: 'compress-pdf-to-500kb',
    name: 'Compress PDF to 500KB',
    shortDescription: 'Compress larger reports, portfolios, and multi-page applications below 500KB.',
    category: 'pdf',
    component: 'pdf-compressor',
    seoTitle: 'Compress PDF to 500KB Online Free | FileSizeTools',
    metaDescription: 'Shrink multi-page PDF files to under 500KB directly in your browser. Ideal for email attachments, reports, and portal uploads.',
    h1: 'Compress PDF to 500KB',
    intro: 'Shrink heavy scanned packets and multi-page application files under 500KB while keeping tables, diagrams, and signatures crisp.',
    formatNote: 'Target: ≤ 500 KB',
    defaultTargetKB: 500,
    steps: [
      'Upload your PDF file.',
      'Keep the 500KB limit or enter a custom target.',
      'Wait for local optimization and download the verified file.',
    ],
    faqs: [
      {
        question: 'Can I keep text sharp on a 5-page PDF at 500KB?',
        answer: 'Yes. With roughly 100KB available per page, standard 5-page letters and forms generally stay clear and readable.',
      },
    ],
    relatedPaths: ['/compress-pdf-to-200kb', '/pdf-compressor', '/merge-pdf', '/resize-pdf'],
  },
  {
    path: '/jpg-to-pdf',
    slug: 'jpg-to-pdf',
    name: 'JPG to PDF',
    shortDescription: 'Combine one or more JPG images into a properly ordered A4, Letter, or fitted PDF document.',
    category: 'pdf',
    component: 'jpg-to-pdf',
    seoTitle: 'JPG to PDF Converter – Fast & Private | FileSizeTools',
    metaDescription: 'Convert one or multiple JPG/JPEG images into a single PDF. Reorder pages, choose A4 or Letter size, set margins, and download instantly.',
    h1: 'JPG to PDF Converter',
    intro: 'Turn scanned photos, receipts, and ID fronts/backs into a clean, print-ready PDF. Reorder images before converting and choose A4, Letter, or exact image-fit pages.',
    formatNote: 'Multiple JPG → 1 PDF',
    popular: true,
    steps: [
      'Upload one or more JPG or JPEG images.',
      'Reorder images using the move buttons to set final PDF page order.',
      'Choose page size (A4, Letter, or Fit Image), orientation, and margin.',
      'Click Convert to PDF and download your document.',
    ],
    faqs: [
      {
        question: 'Can I combine both the front and back of an ID card into one PDF?',
        answer: 'Yes. Upload both photos, arrange their order, choose A4 or Fit Image, and export a single two-page PDF.',
      },
      {
        question: 'How do I shrink the resulting PDF afterwards?',
        answer: 'Once downloaded, open the PDF Compressor tool to compress the PDF to 100KB, 200KB, or 500KB if your portal requires a smaller file.',
      },
    ],
    relatedPaths: ['/png-to-pdf', '/pdf-compressor', '/merge-pdf', '/compress-pdf-to-200kb'],
  },
  {
    path: '/png-to-pdf',
    slug: 'png-to-pdf',
    name: 'PNG to PDF',
    shortDescription: 'Convert PNG screenshots, graphics, and transparent images into crisp multi-page PDF documents.',
    category: 'pdf',
    component: 'png-to-pdf',
    seoTitle: 'PNG to PDF Converter Online Free | FileSizeTools',
    metaDescription: 'Convert PNG images and screenshots into a single PDF with clean white backgrounds, custom page sizes, and margins. Private local conversion.',
    h1: 'PNG to PDF Converter',
    intro: 'Combine PNG screenshots, diagrams, or transparent scans into a unified PDF with automatic white-background handling and configurable A4 or Letter layouts.',
    formatNote: 'Multiple PNG → 1 PDF',
    steps: [
      'Upload one or more PNG images.',
      'Arrange the page order as needed.',
      'Pick A4, Letter, or Fit Image page sizing and margin spacing.',
      'Export and download your PDF.',
    ],
    faqs: [
      {
        question: 'Are transparent PNG backgrounds handled properly?',
        answer: 'Yes. Transparent areas render cleanly over standard white PDF pages without turning black.',
      },
    ],
    relatedPaths: ['/jpg-to-pdf', '/pdf-compressor', '/merge-pdf', '/resize-pdf'],
  },
  {
    path: '/merge-pdf',
    slug: 'merge-pdf',
    name: 'Merge PDF',
    shortDescription: 'Combine multiple PDF documents into one organized file while preserving original vector text and quality.',
    category: 'pdf',
    component: 'merge-pdf',
    seoTitle: 'Merge PDF Files Online – Free & Private | FileSizeTools',
    metaDescription: 'Combine two or more PDF files in any order directly in your browser. Zero quality loss and no server uploads.',
    h1: 'Merge PDF Files',
    intro: 'Join resumes, cover letters, certificates, and forms into one seamless PDF without losing text sharpness or sending private records to a server.',
    formatNote: 'Multiple PDF → 1 PDF',
    steps: [
      'Upload two or more PDF documents.',
      'Reorder the files into your preferred sequence.',
      'Click Merge PDFs and download the combined document.',
    ],
    faqs: [
      {
        question: 'Does merging PDFs reduce document quality?',
        answer: 'No. Pages are copied directly at their original vector resolution and text remains fully selectable and searchable.',
      },
    ],
    relatedPaths: ['/split-pdf', '/pdf-compressor', '/rotate-pdf', '/resize-pdf'],
  },
  {
    path: '/split-pdf',
    slug: 'split-pdf',
    name: 'Split PDF',
    shortDescription: 'Extract specific page ranges into a new PDF or split every page into individual PDFs inside a ZIP.',
    category: 'pdf',
    component: 'split-pdf',
    seoTitle: 'Split PDF – Extract Pages or Split All | FileSizeTools',
    metaDescription: 'Extract specific PDF pages (e.g. 1-3, 5) or split every page into separate PDF files bundled as a ZIP archive. Free and browser-based.',
    h1: 'Split PDF',
    intro: 'Quickly extract the exact pages you need from a long document, or separate every page into its own standalone PDF packaged in a ZIP archive.',
    formatNote: 'Range extract · ZIP all',
    steps: [
      'Upload your PDF document to inspect total page count.',
      'Choose either "Extract specific pages" (e.g. 1-3, 5) or "Split every page into ZIP".',
      'Click Split PDF and download your result.',
    ],
    faqs: [
      {
        question: 'What range formats are supported?',
        answer: 'Use commas for separate pages and dashes for consecutive ranges, such as "1-3, 5, 8-10".',
      },
    ],
    relatedPaths: ['/merge-pdf', '/rotate-pdf', '/pdf-compressor', '/resize-pdf'],
  },
  {
    path: '/rotate-pdf',
    slug: 'rotate-pdf',
    name: 'Rotate PDF',
    shortDescription: 'Fix upside-down or sideways scanned PDF pages individually or all at once with visual thumbnails.',
    category: 'pdf',
    component: 'rotate-pdf',
    seoTitle: 'Rotate PDF Pages Online Free | FileSizeTools',
    metaDescription: 'Rotate individual pages or an entire PDF 90°, 180°, or 270° with live page previews. Permanently save rotated orientation in your browser.',
    h1: 'Rotate PDF Pages',
    intro: 'Fix sideways scans and upside-down contracts permanently. Preview page thumbnails, rotate all pages or individual sheets, and save your corrected PDF.',
    formatNote: '90° · 180° · 270°',
    steps: [
      'Upload a PDF file to load live page previews.',
      'Use quick controls to rotate all pages or click individual rotate buttons under any page.',
      'Click Save Rotated PDF to download the permanently corrected document.',
    ],
    faqs: [
      {
        question: 'Does rotating pages alter the text or image quality?',
        answer: 'No. Rotation updates the PDF page metadata angle only, keeping all text selectable and all graphics lossless.',
      },
    ],
    relatedPaths: ['/split-pdf', '/merge-pdf', '/resize-pdf', '/pdf-compressor'],
  },
  {
    path: '/resize-pdf',
    slug: 'resize-pdf',
    name: 'PDF Page Resizer',
    shortDescription: 'Standardize mismatched PDF pages to A4, A3, A5, Letter, Legal, or custom millimeter dimensions.',
    category: 'pdf',
    component: 'resize-pdf',
    seoTitle: 'Resize PDF Page Size (A4, Letter, Custom) | FileSizeTools',
    metaDescription: 'Convert PDF page dimensions to A4, Letter, Legal, A3, A5, or custom mm sizes while preserving aspect ratio. Free local tool.',
    h1: 'PDF Page Resizer',
    intro: 'Normalize mixed-size PDFs so every page prints cleanly on A4, Letter, Legal, A3, A5, or exact custom dimensions without cropping content.',
    formatNote: 'A4 · Letter · Custom mm',
    steps: [
      'Upload your PDF document.',
      'Select a standard paper preset (A4, Letter, A3, A5, Legal) or enter custom mm dimensions.',
      'Pick automatic, portrait, or landscape orientation and download the resized PDF.',
    ],
    faqs: [
      {
        question: 'Will my PDF content be cut off when resized?',
        answer: 'No. Pages are scaled proportionally and centered on the new canvas size so nothing is clipped.',
      },
    ],
    relatedPaths: ['/pdf-compressor', '/rotate-pdf', '/merge-pdf', '/jpg-to-pdf'],
  },
  {
    path: '/batch-compress',
    slug: 'batch-compress',
    name: 'Batch Image Compressor',
    shortDescription: 'Compress and resize multiple images to the same target KB at once, then download individually or as a ZIP.',
    category: 'image',
    component: 'batch-compress',
    seoTitle: 'Batch Image Compressor & Resizer (ZIP Download) | FileSizeTools',
    metaDescription: 'Compress and resize multiple JPG, PNG, and WebP images to an exact KB target in one batch. Download individually or all together as a ZIP.',
    h1: 'Batch Image Compressor',
    intro: 'Process dozens of images in one pass. Apply a shared target KB ceiling, optional maximum width/height, and output format, then download individual files or one ZIP archive.',
    formatNote: 'Multi-file · ZIP export',
    popular: true,
    steps: [
      'Drop multiple JPG, PNG, or WebP images into the batch queue.',
      'Choose a shared target KB limit, optional maximum dimension, and output format.',
      'Start processing and watch per-file verification update live (cancel anytime).',
      'Download individual files or click "Download All as ZIP".',
    ],
    faqs: [
      {
        question: 'Is there a hard limit on how many images I can batch process?',
        answer: 'Because everything runs inside your browser memory, typical laptops smoothly handle 20–50 images per batch. Larger batches work best when split into smaller groups.',
      },
      {
        question: 'Can I keep individual files if one fails to meet the target?',
        answer: 'Yes. Each row displays its own exact output size and status so you can spot any outlier immediately and adjust settings if needed.',
      },
    ],
    relatedPaths: ['/image-compressor', '/image-resizer', '/compress-image-to-100kb', '/image-to-exact-kb'],
  },
];

export const HOMEPAGE_FAQS: Array<{ question: string; answer: string }> = [
  {
    question: 'Do my images and PDFs ever leave my device?',
    answer: 'No. Every image compressor, resizer, passport photo maker, signature cleaner, and PDF tool on FileSizeTools runs directly inside your browser using native Canvas, PDF.js, pdf-lib, and JSZip engines.',
  },
  {
    question: 'Are file-size targets actually verified?',
    answer: 'Yes. We always inspect the real byte size of the generated file Blob before displaying a result. If a target KB cannot be reached cleanly, we clearly explain why and show the smallest verified size instead of claiming success.',
  },
  {
    question: 'Which formats are supported?',
    answer: 'Image tools support JPG, JPEG, PNG, and WebP inputs with JPG, PNG, or WebP outputs. PDF tools support unencrypted PDF files as well as converting JPG, PNG, and WebP images into PDF documents.',
  },
  {
    question: 'Is FileSizeTools free to use?',
    answer: 'Yes. All core compression, resizing, passport photo, signature, PDF, and batch processing tools are free with no signup or watermark.',
  },
  {
    question: 'Can I process multiple files at once?',
    answer: 'Yes. Use Batch Image Compressor to resize and compress multiple images to the same KB target and export them all in a single ZIP archive.',
  },
];

export function getToolByPath(path: string): ToolDefinition | undefined {
  return TOOLS.find((t) => t.path === path);
}

export function getToolsByCategory(category: ToolCategory): ToolDefinition[] {
  return TOOLS.filter((t) => t.category === category);
}

export function getRelatedTools(paths: string[]): ToolDefinition[] {
  return paths.map((p) => TOOLS.find((t) => t.path === p)).filter((t): t is ToolDefinition => Boolean(t));
}
