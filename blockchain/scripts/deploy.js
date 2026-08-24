// // import hre from "hardhat";

// // async function main() {
// //   const PatientRecord = await hre.ethers.getContractFactory("PatientRecord");
// //   const contract = await PatientRecord.deploy();
// //   const address = await contract.getAddress();
// //   console.log("Contract deployed to:", address);
// // }

// // main().catch(console.error);

// import { Web3 } from 'web3';
// import { readFileSync } from 'fs';

// const web3 = new Web3('http://127.0.0.1:8545');

// const abi = JSON.parse(readFileSync('./artifacts/contracts/PatientRecord.sol/PatientRecord.json', 'utf8')).abi;
// const bytecode = JSON.parse(readFileSync('./artifacts/contracts/PatientRecord.sol/PatientRecord.json', 'utf8')).bytecode;

// const accounts = await web3.eth.getAccounts();
// const contract = new web3.eth.Contract(abi);
// const deployed = await contract.deploy({ data: bytecode }).send({ from: accounts[0], gas: 3000000 });

// console.log("Contract deployed to:", deployed.options.address);

// import hre from "hardhat";

// async function main() {
//   const PatientRecord = await hre.ethers.getContractFactory("PatientRecord");
//   const contract = await PatientRecord.deploy();
//   const address = await contract.getAddress();
//   console.log("Contract deployed to:", address);
// }

// main().catch(console.error);

import 'dotenv/config';
import { Web3 } from 'web3';
import { readFileSync } from 'fs';

// If .env has SEPOLIA_RPC_URL, deploy to real Sepolia testnet (permanent).
// Otherwise fall back to local Hardhat node (temporary, for quick testing).
const RPC_URL = process.env.SEPOLIA_RPC_URL || 'http://127.0.0.1:8545';
const web3 = new Web3(RPC_URL);

const abi = JSON.parse(readFileSync('./artifacts/contracts/PatientRecord.sol/PatientRecord.json', 'utf8')).abi;
const bytecode = JSON.parse(readFileSync('./artifacts/contracts/PatientRecord.sol/PatientRecord.json', 'utf8')).bytecode;

let fromAddress;
if (process.env.SEPOLIA_PRIVATE_KEY) {
  // Deploying to Sepolia — sign with our own wallet's private key.
  const account = web3.eth.accounts.privateKeyToAccount(process.env.SEPOLIA_PRIVATE_KEY);
  web3.eth.accounts.wallet.add(account);
  fromAddress = account.address;
} else {
  // Local Hardhat node — it provides ready-to-use unlocked accounts.
  fromAddress = (await web3.eth.getAccounts())[0];
}

console.log("Deploying from:", fromAddress, "to", RPC_URL);

const contract = new web3.eth.Contract(abi);
const deployed = await contract.deploy({ data: bytecode }).send({ from: fromAddress, gas: 3000000 });

console.log("Contract deployed to:", deployed.options.address);