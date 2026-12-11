import { formatAddress, formatTxHash, getExplorerUrl, isLocalBlockchain } from "../utils/blockchain";

const BlockchainProofStatus = ({ loading, status, error }) => {
  const explorerUrl = status?.txHash ? getExplorerUrl(status.txHash) : "#";
  const isLocal = isLocalBlockchain();

  return (
    <>
      {loading && (
        <div className="mt-4 p-4 bg-indigo-50 border border-indigo-200 rounded-xl text-indigo-800 flex items-center justify-center space-x-2 text-sm font-medium">
          <div className="animate-spin rounded-full h-4 w-4 border-2 border-indigo-600 border-t-transparent"></div>
          <span>Waiting for wallet permission (0 gas fee)...</span>
        </div>
      )}

      {status && (
        <div className="mt-4 p-4 bg-emerald-50 border border-emerald-300 rounded-xl text-emerald-950 text-left">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center space-x-2 font-semibold text-emerald-800">
              <span className="text-emerald-600 font-bold text-base">✓</span>
              <span>Recorded on Blockchain</span>
            </div>
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-200/70 text-emerald-900">
              {status.gasFee || "0 ETH (0 Gas)"}
            </span>
          </div>
          <div className="mt-2 text-xs space-y-1 font-mono text-gray-700">
            <div>
              <span className="font-sans font-medium text-gray-500">Transaction: </span>
              {isLocal || explorerUrl === "#" ? (
                <span className="text-blue-700 font-semibold" title={status.txHash}>
                  {formatTxHash(status.txHash)}
                </span>
              ) : (
                <a
                  href={explorerUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-blue-600 hover:underline font-semibold"
                >
                  {formatTxHash(status.txHash)}
                </a>
              )}
              {status.blockNumber != null && (
                <span className="ml-2 text-gray-500 font-sans">
                  (Block #{status.blockNumber})
                </span>
              )}
            </div>
            {status.actor && (
              <div>
                <span className="font-sans font-medium text-gray-500">Signed By: </span>
                <span>{formatAddress(status.actor)}</span>
              </div>
            )}
            <div>
              <span className="font-sans font-medium text-gray-500">Gas Used: </span>
              <span className="text-emerald-700 font-semibold">
                {status.gasUsed ?? "0"} Wei (0 ETH)
              </span>
            </div>
            <div>
              <span className="font-sans font-medium text-gray-500">Data Hash: </span>
              <span className="break-all">{status.dataHash}</span>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs">
          ⚠️ {error}
        </div>
      )}
    </>
  );
};

export default BlockchainProofStatus;
