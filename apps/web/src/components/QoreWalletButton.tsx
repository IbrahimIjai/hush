import { useEffect, useState } from "react"
import { getAddress } from "viem"
import {
  addQoreEvmToWallet,
  connectQorex,
  getQorexNative,
  hasQorexSignAndBroadcast,
} from "@qorechain/wallet-adapter"
import { Wallet } from "lucide-react"
import { Button } from "@/components/ui/button"

type EthereumProvider = {
  request(args: { method: string; params?: unknown[] }): Promise<unknown>
  on?(event: "accountsChanged", listener: (accounts: string[]) => void): void
  removeListener?(event: "accountsChanged", listener: (accounts: string[]) => void): void
}

declare global {
  interface Window {
    ethereum?: EthereumProvider
    qorex?: { native?: EthereumProvider & { capabilities?: string[]; enable(chainId: string): Promise<unknown> } }
  }
}

const shortAddress = (address: string) => `${address.slice(0, 6)}…${address.slice(-4)}`

type WalletProvider = {
  uuid: string
  name: string
  icon?: string
  rdns: string
  provider: EthereumProvider
}

export function QoreWalletButton() {
  const [address, setAddress] = useState("")
  const [walletName, setWalletName] = useState("")
  const [providers, setProviders] = useState<WalletProvider[]>([])
  const [dialogOpen, setDialogOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    const discovered = new Map<string, WalletProvider>()
    if (window.ethereum) {
      discovered.set("injected", {
        uuid: "injected",
        name: "Browser wallet",
        rdns: "injected",
        provider: window.ethereum,
      })
    }

    const handleAnnouncement = (event: Event) => {
      const detail = (event as CustomEvent<{ info: Omit<WalletProvider, "provider">; provider: EthereumProvider }>).detail
      if (!detail?.info || !detail.provider) return
      discovered.set(detail.info.uuid || detail.info.rdns, {
        uuid: detail.info.uuid,
        name: detail.info.name,
        icon: detail.info.icon,
        rdns: detail.info.rdns,
        provider: detail.provider,
      })
      setProviders([...discovered.values()])
    }

    window.addEventListener("eip6963:announceProvider", handleAnnouncement)
    window.dispatchEvent(new Event("eip6963:requestProvider"))
    setProviders([...discovered.values()])
    return () => window.removeEventListener("eip6963:announceProvider", handleAnnouncement)
  }, [])

  async function connectEvm(provider: EthereumProvider, name: string) {
    setBusy(true)
    setError("")
    try {
      await addQoreEvmToWallet(provider, {
        evmChainId: 9800,
        rpcUrl: "https://evm-testnet.qore.host",
        explorerUrl: "https://explore.qore.network",
        testnet: true,
      })
      const accounts = await provider.request({ method: "eth_requestAccounts" }) as string[]
      setAddress(accounts[0] ? getAddress(accounts[0]) : "")
      setWalletName(name)
      setDialogOpen(false)
      provider.on?.("accountsChanged", accountsChanged)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message.slice(0, 160) : "Could not connect wallet")
    } finally {
      setBusy(false)
    }
  }

  function accountsChanged(accounts: string[]) {
    setAddress(accounts[0] ? getAddress(accounts[0]) : "")
  }

  async function connectQoreX() {
    setBusy(true)
    setError("")
    try {
      await connectQorex({ chainId: "qorechain-diana" })
      setWalletName("QoreX")
      setAddress("")
      setDialogOpen(false)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message.slice(0, 160) : "Could not connect QoreX")
    } finally {
      setBusy(false)
    }
  }

  function disconnect() {
    setAddress("")
    setWalletName("")
  }

  return (
    <div>
      <Button
        className="connect-button"
        variant="outline"
        type="button"
        onClick={address || walletName ? disconnect : () => setDialogOpen(true)}
        disabled={busy}
        title={error || (walletName ? `Connected with ${walletName}` : "Choose a QoreChain wallet")}
      >
        <Wallet aria-hidden="true" />
        {busy ? "Connecting…" : address ? shortAddress(address) : walletName || "Connect wallet"}
      </Button>

      {dialogOpen && (
        <div className="wallet-dialog-backdrop" role="presentation" onMouseDown={() => setDialogOpen(false)}>
          <section
            className="wallet-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="wallet-dialog-title"
            onMouseDown={event => event.stopPropagation()}
          >
            <div className="wallet-dialog-header">
              <div>
                <small>QoreChain Diana</small>
                <h2 id="wallet-dialog-title">Connect a wallet</h2>
              </div>
              <button type="button" className="wallet-dialog-close" onClick={() => setDialogOpen(false)} aria-label="Close wallet selector">×</button>
            </div>

            <div className="wallet-options">
              {hasQorexSignAndBroadcast(getQorexNative()) && (
                <button type="button" className="wallet-option" onClick={() => void connectQoreX()} disabled={busy}>
                  <span className="wallet-option-icon">QX</span>
                  <span><strong>QoreX</strong><small>Official QoreChain wallet</small></span>
                </button>
              )}
              {providers.map(provider => (
                <button
                  key={provider.uuid}
                  type="button"
                  className="wallet-option"
                  onClick={() => void connectEvm(provider.provider, provider.name)}
                  disabled={busy}
                >
                  {provider.icon
                    ? <img className="wallet-option-icon" src={provider.icon} alt="" />
                    : <span className="wallet-option-icon">{provider.name.slice(0, 2).toUpperCase()}</span>}
                  <span><strong>{provider.name}</strong><small>EVM wallet</small></span>
                </button>
              ))}
              {!hasQorexSignAndBroadcast(getQorexNative()) && providers.length === 0 && (
                <p className="wallet-empty">No wallet detected. Install QoreX or MetaMask, then try again.</p>
              )}
            </div>
            {error && <p className="wallet-error" role="alert">{error}</p>}
          </section>
        </div>
      )}
    </div>
  )
}
