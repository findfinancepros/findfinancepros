export default function robots() {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/admin', '/dashboard', '/claim/', '/api/'],
    },
    sitemap: 'https://www.findfinancepros.com/sitemap.xml',
  };
}
