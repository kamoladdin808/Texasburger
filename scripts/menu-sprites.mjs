// Saves the small dish pictures drawn by tools/menu-sprites.html into public/images/3d.
// 1) npm run dev  2) node scripts/menu-sprites.mjs  3) open /tools/menu-sprites.html in the browser.
import { createServer } from 'node:http'
import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const folder = fileURLToPath(new URL('../public/images/3d/', import.meta.url))
mkdirSync(folder, { recursive: true })
createServer((request, response) => {
  response.setHeader('Access-Control-Allow-Origin', 'http://localhost:5173')
  const id = request.url.slice(1)
  if (id === 'end') { response.end('ok'); console.log('done'); process.exit(0) }
  if (request.method !== 'POST' || request.headers.origin !== 'http://localhost:5173' || !/^[a-z0-9-]+$/.test(id)) { response.statusCode = 400; return response.end() }
  const parts = []
  request.on('data', (part) => parts.push(part)).on('end', () => { writeFileSync(folder + id + '.webp', Buffer.concat(parts)); response.end('ok') })
}).listen(5199, '127.0.0.1')
