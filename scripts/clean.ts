import { rm } from "node:fs/promises"

const generatedPaths = [
  "apps/web/dist",
  "apps/web/.vite",
  "web/.vite",
  "contracts/cache",
  "contracts/out",
  "contracts/broadcast",
]

await Promise.all(
  generatedPaths.map((path) => rm(path, { recursive: true, force: true })),
)

console.log("Removed generated web and Foundry output.")
