import { customAlphabet } from 'nanoid';
const nano = customAlphabet('0123456789abcdefghijklmnopqrstuvwxyz', 16);
export const id = (prefix) => `${prefix}_${nano()}`;
