import { useEffect, useRef, useState } from "react";
import {
  formatAddress,
  formatTxHash,
  registerPermissionPromptHandler,
  unregisterPermissionPromptHandler,
} from "../utils/blockchain";

/**
 * MetaMask-style in-app gasless transaction permission dialog used when
 * window.ethereum is unavailable in the current browser.
 */
const GaslessPermissionModal = () => {
  const [request, setRequest] = useState(null);
  const resolverRef = useRef(null);

  useEffect(() => {
    registerPermissionPromptHandler((details) => {
      return new Promise((resolve) => {
        resolverRef.current = resolve;
        setRequest(details);
      });
    });

    return () => {
      unregisterPermissionPromptHandler();
      if (resolverRef.current) {
        resolverRef.current(false);
        resolverRef.current = null;
      }
    };
  }, []);

  if (!request) return null;

  const handleDecision = (approved) => {
    const resolve = resolverRef.current;
    resolverRef.current = null;
    setRequest(null);
    if (resolve) resolve(approved);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-4 text-slate-950 flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <span className="text-2xl">🦊</span>
            <div>
              <h3 className="font-bold text-base leading-tight">
                Transaction Permission Request
              </h3>
              <p className="text-xs font-medium opacity-85">
                AgastyaTrace Gasless Signer (Zero Gas)
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-white/90 text-emerald-800 font-bold text-[11px]">
            0 ETH Gas
          </span>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 text-sm">
          <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5">
            <span className="text-xs font-medium text-slate-500">Account</span>
            <span className="font-mono text-xs font-semibold text-slate-800">
              {formatAddress(request.actor)}
            </span>
          </div>

          <div className="bg-indigo-50/70 border border-indigo-100 rounded-xl p-3.5 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Action</span>
              <span className="font-bold text-indigo-800">{request.eventType}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Chain ID</span>
              <span className="font-mono text-slate-800">{request.chainId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Contract</span>
              <span className="font-mono text-slate-800">
                {formatAddress(request.contractAddress)}
              </span>
            </div>
            <div className="pt-1 border-t border-indigo-100">
              <span className="text-slate-500 block mb-0.5">Data Hash</span>
              <span className="font-mono text-[11px] text-slate-700 break-all">
                {formatTxHash(request.dataHash)}
              </span>
            </div>
          </div>

          {/* Gas Fee Box */}
          <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3">
            <div>
              <div className="text-xs font-semibold text-emerald-900">
                Estimated Gas Fee
              </div>
              <div className="text-[11px] text-emerald-700">
                Gasless meta-transaction — no ETH deducted
              </div>
            </div>
            <div className="text-right font-mono">
              <div className="text-sm font-bold text-emerald-700">0.0000 ETH</div>
              <div className="text-[10px] text-emerald-600">0 Wei</div>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="px-5 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end space-x-3">
          <button
            type="button"
            onClick={() => handleDecision(false)}
            className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 font-semibold text-sm transition-colors"
          >
            Reject
          </button>
          <button
            type="button"
            onClick={() => handleDecision(true)}
            className="px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white font-semibold text-sm shadow-sm transition-all"
          >
            Confirm (0 Gas)
          </button>
        </div>
      </div>
    </div>
  );
};

export default GaslessPermissionModal;
