module.exports = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Always fetch fresh data when moving between pages (the default keeps dynamic pages for 30s,
  // which would show old attendance numbers right after marking).
  experimental: { staleTimes: { dynamic: 0, static: 30 } },
};
