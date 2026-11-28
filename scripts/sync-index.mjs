import { buildIndex } from "./lib/registry.mjs"
import { reportError } from "./lib/rules.mjs"

const DEFAULT_SYNC_URL = "https://orahako.welain.com/api/plugins"
const MAX_INDEX_BYTES = 256 * 1024

async function main() {
  const token = process.env.REGISTRY_TOKEN
  if (!token) throw new Error("REGISTRY_TOKEN is required")

  const index = buildIndex()
  const body = JSON.stringify(index)
  const bytes = Buffer.byteLength(body)
  if (bytes > MAX_INDEX_BYTES) {
    throw new Error(`Compact plugin index is ${bytes} bytes; limit is ${MAX_INDEX_BYTES}`)
  }

  const response = await fetch(process.env.REGISTRY_SYNC_URL || DEFAULT_SYNC_URL, {
    method: "PUT",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
    },
    body,
    signal: AbortSignal.timeout(30_000),
  })
  const responseText = await response.text()
  if (!response.ok) {
    throw new Error(
      `Index sync returned HTTP ${response.status}: ${responseText.slice(0, 500)}`
    )
  }

  const releases = index.plugins.reduce((count, plugin) => count + plugin.versions.length, 0)
  console.log(
    `Published compact plugin index: ${index.plugins.length} plugins, ${releases} releases, ${bytes} bytes, updatedAt ${index.updatedAt}`
  )
}

try {
  await main()
} catch (error) {
  reportError(error)
}
