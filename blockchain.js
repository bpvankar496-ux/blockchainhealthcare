// import { Web3 } from 'web3';
// import { readFileSync } from 'fs';

// const web3 = new Web3('http://127.0.0.1:8545');

// const contractABI = JSON.parse(
//   readFileSync('./blockchain/artifacts/contracts/PatientRecord.sol/PatientRecord.json', 'utf8')
// ).abi;

// const CONTRACT_ADDRESS = '0x5FbDB2315678afecb367f032d93F642f64180aa3';

// export const contract = new web3.eth.Contract(contractABI, CONTRACT_ADDRESS);
// export const accounts = await web3.eth.getAccounts();

// export async function addPatientRecord(patientId, doctorName, diagnosis, prescription) {
//   await contract.methods.addRecord(patientId, doctorName, diagnosis, prescription)
//     .send({ from: accounts[0], gas: 300000 });
// }

// export async function getPatientHistory(patientId) {
//   return await contract.methods.getRecords(patientId).call();
// }

import 'dotenv/config';
import { Web3 } from 'web3';
import { readFileSync } from 'fs';

// If SEPOLIA_RPC_URL is set in .env, use the real Sepolia testnet (permanent).
// Otherwise fall back to the local Hardhat node (temporary, for quick testing).
const RPC_URL = process.env.SEPOLIA_RPC_URL || 'http://127.0.0.1:8545';
const web3 = new Web3(RPC_URL);

// Hardhat's local node doesn't keep mining empty blocks after a tx,
// so Web3's default confirmation-wait (multiple blocks) can time out
// even though the transaction already succeeded. 1 confirmation is enough locally.
web3.eth.transactionConfirmationBlocks = 1;
web3.eth.transactionPollingTimeout = 60000; // 60s safety timeout (Sepolia is slower than local)

// On Sepolia there's no local "unlocked account" like Hardhat gives you —
// we need to load our own account from the private key in .env to sign transactions.
let senderAddress = null;
if (process.env.SEPOLIA_PRIVATE_KEY) {
  const account = web3.eth.accounts.privateKeyToAccount(process.env.SEPOLIA_PRIVATE_KEY);
  web3.eth.accounts.wallet.add(account);
  senderAddress = account.address;
}

const contractABI = JSON.parse(
  readFileSync('./blockchain/artifacts/contracts/PatientRecord.sol/PatientRecord.json', 'utf8')
).abi;

const CONTRACT_ADDRESS = '0xb4DCB8c01a1e12eD54dC512DFd541cd39329fdc2'; // ✅ Deployed on Sepolia testnet

const contract = new web3.eth.Contract(contractABI, CONTRACT_ADDRESS);

// Multiple blockchain writes can get triggered close together (login + registration +
// prescription etc). Sending them at the same time confuses the nonce (transaction
// counter), causing "nonce too low" errors. This queue forces them to go out one at a
// time, each with its own correctly-incremented nonce, so they never collide.
let txQueue = Promise.resolve();
let nextNonce = null;

async function sendQueuedTx(patientId, doctorName, diagnosis, prescription) {
  const from = senderAddress || (await web3.eth.getAccounts())[0];

  if (nextNonce === null) {
    // First transaction — ask the network what the next free nonce is.
    nextNonce = await web3.eth.getTransactionCount(from, 'pending');
  }
  const myNonce = nextNonce;
  nextNonce = BigInt(nextNonce) + 1n;

  const receipt = await contract.methods.addRecord(patientId, doctorName, diagnosis, prescription)
    .send({ from, gas: 300000, nonce: myNonce });
  return { txHash: receipt.transactionHash, blockNumber: Number(receipt.blockNumber) };
}

export async function addPatientRecord(patientId, doctorName, diagnosis, prescription) {
  // Chain onto the queue so this call waits for any earlier one to finish first.
  const result = txQueue.then(() => sendQueuedTx(patientId, doctorName, diagnosis, prescription));
  // Keep the queue alive even if this particular call fails, so later calls still run.
  txQueue = result.catch(() => {});
  return result;
}

export async function getPatientHistory(patientId) {
  const records = await contract.methods.getRecords(patientId).call();
  // Web3 v4 returns uint256 fields (timestamp) as BigInt, which JSON.stringify
  // cannot serialize by default — convert to plain numbers before sending.
  return records.map(r => ({
    patientId: r.patientId,
    doctorName: r.doctorName,
    diagnosis: r.diagnosis,
    prescription: r.prescription,
    timestamp: Number(r.timestamp)
  }));
}