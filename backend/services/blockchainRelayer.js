const fs = require("fs");
const path = require("path");

function loadEthers() {
  try {
    return require("ethers");
  } catch {
    try {
      return require(path.join(__dirname, "../../node_modules/ethers"));
    } catch {
      return require(path.join(__dirname, "../../client/node_modules/ethers"));
    }
  }
}

const { ethers } = loadEthers();

// Standard Hardhat #0 local dev key (used only on local zero-gas RPC when no RELAYER_PRIVATE_KEY is configured)
const DEFAULT_LOCAL_RELAYER_KEY =
  "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";

const PROOF_TYPES = {
  StageProof: [
    { name: "action", type: "string" },
    { name: "chainId", type: "string" },
    { name: "eventType", type: "string" },
    { name: "dataHash", type: "bytes32" },
    { name: "actor", type: "address" },
    { name: "gasFee", type: "string" },
    { name: "timestamp", type: "uint256" },
  ],
};

function loadContractArtifact() {
  const clientArtifactPath = path.join(
    __dirname,
    "../../client/src/contracts/AgastyaTrace.json"
  );
  return JSON.parse(fs.readFileSync(clientArtifactPath, "utf8"));
}

/**
 * Verify a user's gasless EIP-712 permission signature and submit the proof
 * on-chain via the backend relayer with zero gas charged to the user.
 */
async function relayStageProof({
  chainId,
  eventType,
  dataHash,
  actor,
  timestamp,
  signature,
  domain,
}) {
  if (!chainId || typeof chainId !== "string") {
    throw new Error("Valid chainId is required.");
  }
  if (!eventType || typeof eventType !== "string") {
    throw new Error("Valid eventType is required.");
  }
  if (!ethers.isHexString(dataHash, 32)) {
    throw new Error("Valid 32-byte dataHash is required.");
  }
  if (!ethers.isAddress(actor)) {
    throw new Error("Valid actor address is required.");
  }
  if (!signature || typeof signature !== "string") {
    throw new Error("User permission signature is required.");
  }

  const normalizedDomain = {
    name: "AgastyaTrace",
    version: "1",
    ...(domain?.chainId ? { chainId: Number(domain.chainId) } : {}),
  };

  const message = {
    action: "Record Supply-Chain Stage Proof (Zero Gas)",
    chainId: String(chainId),
    eventType: String(eventType),
    dataHash,
    actor: ethers.getAddress(actor),
    gasFee: "0 ETH (Gasless)",
    timestamp: BigInt(timestamp),
  };

  const recoveredAddress = ethers.verifyTypedData(
    normalizedDomain,
    PROOF_TYPES,
    message,
    signature
  );

  if (recoveredAddress.toLowerCase() !== actor.toLowerCase()) {
    throw new Error("Invalid permission signature: signer does not match actor address.");
  }

  const artifact = loadContractArtifact();
  const contractAddress = process.env.CONTRACT_ADDRESS || artifact.address;
  const rpcUrl = process.env.BLOCKCHAIN_RPC_URL || "http://127.0.0.1:8545";

  const provider = new ethers.JsonRpcProvider(rpcUrl);
  const relayerKey =
    process.env.RELAYER_PRIVATE_KEY ||
    process.env.PRIVATE_KEY ||
    DEFAULT_LOCAL_RELAYER_KEY;
  const relayerWallet = new ethers.Wallet(relayerKey, provider);
  const contract = new ethers.Contract(contractAddress, artifact.abi, relayerWallet);

  // Enforce zero gas overrides when the target RPC supports 0 gasPrice (e.g. local-rpc.cjs)
  const feeData = await provider.getFeeData();
  const isZeroGasNetwork = feeData.gasPrice === 0n;
  const txOverrides = isZeroGasNetwork
    ? { type: 0, gasPrice: 0n, gasLimit: 150000n }
    : {};

  let tx;
  if (typeof contract.addEventFor === "function") {
    tx = await contract.addEventFor(
      String(chainId),
      String(eventType),
      dataHash,
      ethers.getAddress(actor),
      txOverrides
    );
  } else {
    tx = await contract.addEvent(
      String(chainId),
      String(eventType),
      dataHash,
      txOverrides
    );
  }

  const receipt = await tx.wait();
  const gasUsed = receipt?.gasUsed != null ? receipt.gasUsed.toString() : "0";

  return {
    success: true,
    gasless: true,
    txHash: tx.hash,
    blockNumber: Number(receipt.blockNumber),
    dataHash,
    actor: ethers.getAddress(actor),
    relayer: relayerWallet.address,
    eventType,
    chainId,
    gasUsed,
    gasFee: gasUsed === "0" || isZeroGasNetwork ? "0 ETH (0 Gas)" : "Sponsored by Relayer (0 ETH user cost)",
  };
}

module.exports = {
  PROOF_TYPES,
  relayStageProof,
};
