import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The built page may only run its own scripts: the policy goes into index.html, so it works on any hosting,
// and into _headers together with the rules a page cannot set for itself (Netlify, Cloudflare Pages).
function security() {
  let out = 'dist'
  return {
    name: 'texas-security',
    apply: 'build',
    configResolved(config) { out = config.build.outDir },
    closeBundle() {
      const file = out + '/index.html', page = readFileSync(file, 'utf8').replace(/\r\n/g, '\n') // browsers hash scripts with plain line ends
      const hashes = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(([, code]) => "'sha256-" + createHash('sha256').update(code).digest('base64') + "'")
      const policy = [
        "default-src 'self'", "script-src 'self' " + hashes.join(' '), "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:",
        "font-src 'self'", "connect-src 'self'", 'frame-src https://maps.google.com https://www.google.com', "object-src 'none'", "base-uri 'none'", "form-action 'self'"
      ].join('; ')
      writeFileSync(file, page.replace('<meta charset="UTF-8" />', '<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="' + policy + '" />'))
      writeFileSync(out + '/_headers', `/*
  Content-Security-Policy: ${policy}; frame-ancestors 'none'
  X-Frame-Options: DENY
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
/assets/*
  Cache-Control: public, max-age=31536000, immutable
/fonts/*
  Cache-Control: public, max-age=2592000
/images/*
  Cache-Control: public, max-age=86400, stale-while-revalidate=604800
/models/*
  Cache-Control: public, max-age=86400, stale-while-revalidate=604800
`)
    }
  }
}

// Phones without svh and dvh (iOS before 15.4) get the same rule in vh first.
const oldHeights = {
  postcssPlugin: 'old-heights',
  Declaration(rule) {
    if (rule.prop.startsWith('--') || !/\d[sd]vh/.test(rule.value)) return
    const value = rule.value.replace(/(\d)[sd]vh/g, '$1vh')
    if (rule.prev()?.value !== value) rule.cloneBefore({ value })
  }
}

export default defineConfig({ plugins: [react(), security()], css: { postcss: { plugins: [oldHeights] } } })
