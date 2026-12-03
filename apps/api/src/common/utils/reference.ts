import { customAlphabet } from 'nanoid';

const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const code = customAlphabet(alphabet, 6);

export function reference(prefix: 'LD' | 'VW' | 'PF' | 'OR'): string {
  return `${prefix}-${code()}`;
}

export function token(size = 32): string {
  return customAlphabet('abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', size)();
}
