import fs from 'fs/promises';
import path from 'path';
import { BankData } from './template-engine';

export interface BankDataFile {
  banks: Record<string, BankData>;
}

const BANK_DATA_PATH = path.join(process.cwd(), 'templates', 'banks', 'bank-data.json');

export async function loadBankData(): Promise<BankDataFile> {
  const content = await fs.readFile(BANK_DATA_PATH, 'utf-8');
  return JSON.parse(content);
}

export async function getBankData(bankId: string): Promise<BankData | null> {
  const data = await loadBankData();
  return data.banks[bankId] || null;
}

export async function updateBankData(bankId: string, bankData: BankData): Promise<void> {
  const data = await loadBankData();
  data.banks[bankId] = bankData;
  await fs.writeFile(BANK_DATA_PATH, JSON.stringify(data, null, 2), 'utf-8');
}

export async function getAllBankIds(): Promise<string[]> {
  const data = await loadBankData();
  return Object.keys(data.banks);
}

export async function getAllBanks(): Promise<Record<string, BankData>> {
  const data = await loadBankData();
  return data.banks;
}

export async function bankExists(bankId: string): Promise<boolean> {
  const data = await loadBankData();
  return Boolean(data.banks[bankId]);
}

export async function createBankData(bankId: string, bankData: BankData): Promise<void> {
  const data = await loadBankData();
  if (data.banks[bankId]) {
    throw new Error(`Bank with id "${bankId}" already exists`);
  }

  data.banks[bankId] = bankData;
  await fs.writeFile(BANK_DATA_PATH, JSON.stringify(data, null, 2), 'utf-8');
}






