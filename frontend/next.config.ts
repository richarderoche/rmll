import bundleAnalyzer from '@next/bundle-analyzer'
import type {NextConfig} from 'next'
import {groq} from 'next-sanity'
import {client} from './sanity/lib/client'

const redirectsQuery = groq`*[
	_type == "redirect" &&
	!(_id in path("drafts.**")) &&
	defined(fromPath)
] {
	'source': fromPath,
	'destination': select(
		destinationType == "external" => toUrl,
		destinationType == "internal" => select(
			to->_type == "home" => "/",
			to->_type == "page" && defined(to->slug.current) => "/" + to->slug.current,
			to->_type == "newsletter" && defined(to->slug.current) => "/newsletters/" + to->slug.current,
			null
		),
		null
	),
	permanent,
}`

/** WordPress dated permalinks: /YYYY, /YYYY/MM, /YYYY/MM/DD, /YYYY/MM/DD/slug… (2009–2025 only) */
const legacyWpYear = Array.from({length: 2025 - 2009 + 1}, (_, i) => String(2009 + i)).join('|')
const legacyBlogRedirects = [
  {
    source: `/:year(${legacyWpYear})/:month(\\d{2})/:day(\\d{2})/:slug*`,
    destination: '/news-press',
    permanent: true,
  },
  {
    source: `/:year(${legacyWpYear})/:month(\\d{2})`,
    destination: '/news-press',
    permanent: true,
  },
  {
    source: `/:year(${legacyWpYear})`,
    destination: '/news-press',
    permanent: true,
  },
]

const nextConfig: NextConfig = {
  reactCompiler: true,
  poweredByHeader: false,
  images: {
    dangerouslyAllowSVG: true,
    remotePatterns: [{protocol: 'https', hostname: 'cdn.sanity.io'}],
  },
  compiler: {
    reactRemoveProperties: true,
  },
  typescript: {
    ignoreBuildErrors: process.env.VERCEL_ENV === 'production',
  },
  logging: {
    browserToTerminal: true,
    fetches: {
      fullUrl: false,
      hmrRefreshes: false,
    },
  },
  devIndicators: false,
  compress: true,
  experimental: {
    taint: true,
    optimizePackageImports: [
      'gsap',
      'lenis',
      'zustand',
      '@sanity/client',
      '@sanity/image-url',
      '@sanity/asset-utils',
    ],
  },
  redirects: async () => {
    const allRedirects = await client.fetch(redirectsQuery)

    // Plain fromPath strings are exact matches in Next redirects (not prefixes).
    // Filter incomplete docs; coerce permanent to boolean.
    const sanitizedRedirects = allRedirects
      .filter(
        (r): r is {source: string; destination: string; permanent?: boolean} =>
          typeof r?.source === 'string' &&
          r.source.startsWith('/') &&
          typeof r?.destination === 'string' &&
          r.destination.length > 0,
      )
      .map((r) => ({
        source: r.source,
        destination: r.destination,
        permanent: Boolean(r.permanent),
      }))

    return [...sanitizedRedirects, ...legacyBlogRedirects]
  },
}

const bundleAnalyzerPlugin = bundleAnalyzer({
  enabled: process.env.ANALYZE === 'true',
})

const NextApp = () => {
  const plugins = [bundleAnalyzerPlugin]
  return plugins.reduce((config, plugin) => plugin(config), nextConfig)
}

export default NextApp
