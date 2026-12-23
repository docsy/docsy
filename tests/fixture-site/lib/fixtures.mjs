// Fixture content and output probes shared across suites.

export const frontMatter = (fields) =>
  `---\n${Object.entries(fields)
    .map(([k, v]) => `${k}: ${v}`)
    .join('\n')}\n---\n`;

// The user guide's llms.txt outputs (Agent support § llms.txt › Enable),
// without print.
export const llmsOutputs = `outputs:
  home: [HTML, markdown, LLMS]
  page: [HTML, markdown]
  section: [HTML, RSS, markdown]
`;

export const describedbyLinks = (html) =>
  html.split('</head>')[0].match(/<link rel="describedby" [^>]*>/g) ?? [];

// Hrefs in the sidebar, in document order.
export const navLinks = (h) => {
  const m = h.match(/<nav class="td-sidebar-nav[\s\S]*?<\/nav>/);
  return m ? [...m[0].matchAll(/href="([^"]+)"/g)].map((x) => x[1]) : [];
};

export const chrome = {
  navbar: (h) => /class="td-navbar[\s"]/.test(h),
  footer: (h) => /class="td-footer[\s"]/.test(h),
  placeholder: (h, region, donor) =>
    h.includes(
      `class="td-chrome-placeholder" data-chrome-donor="${donor}" data-chrome-region="${region}"`,
    ),
};
