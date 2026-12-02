import { sealPackageStatus } from "@private-batch/seal"

export default function App() {
  return (
    <main>
      <section className="card">
        <p className="eyebrow">Private Batch</p>
        <h1>Project ready</h1>
        <p>
          The React frontend is running inside a Bun workspace. Shared sealing
          utilities are available from <code>@private-batch/seal</code>.
        </p>
        <p className="status">Seal package: {sealPackageStatus}</p>
      </section>
    </main>
  )
}
