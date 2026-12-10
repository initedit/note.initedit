import { AES } from '@stablelib/aes';
import { GCM } from '@stablelib/gcm';
import { scrypt } from 'scrypt-js';
import { NoteService } from './note.service';

// Kept only for one-time migration of the pre-v2 AES-CTR format.
const legacyAes = require('aes-js');

const encoder = new TextEncoder();
const decoder = new TextDecoder();
const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LENGTH = 32;
const NONCE_LENGTH = 12;

function base64(bytes: Uint8Array): string {
  let binary = '';
  bytes.forEach((value) => binary += String.fromCharCode(value));
  return btoa(binary);
}

function fromBase64(value: string): Uint8Array {
  const binary = atob(value);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

export interface PasswordMaterial {
  token: string;
  key: string;
  salt: string;
}

export default class Utils {
  private static noteService: NoteService;

  constructor(private noteService: NoteService) {
    Utils.noteService = noteService;
  }

  static async createPasswordMaterial(password: string, salt?: string): Promise<PasswordMaterial> {
    const saltBytes = salt ? fromBase64(salt) : crypto.getRandomValues(new Uint8Array(16));
    const key = await scrypt(encoder.encode(password), saltBytes, SCRYPT_N, SCRYPT_R, SCRYPT_P, KEY_LENGTH);
    const keyValue = base64(key);
    const saltValue = base64(saltBytes);
    return { token: `v2.${saltValue}.${keyValue}`, key: keyValue, salt: saltValue };
  }

  static getKeyFromToken(token: string): string {
    const parts = token.split('.');
    if (parts.length !== 3 || parts[0] !== 'v2') {
      throw new Error('Unsupported password token');
    }
    return parts[2];
  }

  static isV2Token(token: string): boolean {
    return token.split('.').length === 3 && token.startsWith('v2.');
  }

  static legacyPasswordToken(slug: string, password: string): string {
    const key = Utils.legacyNormalizeKey(password);
    const aesCtr = new legacyAes.ModeOfOperation.ctr(key, new legacyAes.Counter(5));
    return legacyAes.utils.hex.fromBytes(aesCtr.encrypt(legacyAes.utils.utf8.toBytes(`/${slug}`)));
  }

  static legacyNoteDecrypt(slug: string, text: string, legacyToken: string): string {
    const key = Utils.legacyNormalizeKey(legacyToken);
    const aesCtr = new legacyAes.ModeOfOperation.ctr(key, new legacyAes.Counter(5));
    const bytes = legacyAes.utils.hex.toBytes(text);
    return legacyAes.utils.utf8.fromBytes(aesCtr.decrypt(bytes));
  }

  private static legacyNormalizeKey(value: string): number[] {
    let normalized = value;
    while (normalized.length < 16) {
      normalized = `0${normalized}`;
    }
    return legacyAes.utils.utf8.toBytes(normalized.substring(0, 16));
  }

  static noteEncrypt(slug: string, text: string, passKey?: string): string {
    const key = fromBase64(passKey ? Utils.getKeyFromToken(passKey) : localStorage.getItem(`${slug}_PASS`) ?? '');
    if (key.length !== KEY_LENGTH) {
      throw new Error('Missing note encryption key');
    }
    const nonce = crypto.getRandomValues(new Uint8Array(NONCE_LENGTH));
    const sealed = new GCM(new AES(key)).seal(nonce, encoder.encode(text));
    return `v2.${base64(nonce)}.${base64(sealed)}`;
  }

  static noteDecrypt(slug: string, text: string, passKey?: string): string {
    const parts = text.split('.');
    if (parts.length !== 3 || parts[0] !== 'v2') {
      const legacyToken = passKey && !Utils.isV2Token(passKey)
        ? passKey
        : localStorage.getItem(slug) ?? '';
      return Utils.legacyNoteDecrypt(slug, text, legacyToken);
    }
    const key = fromBase64(passKey ? Utils.getKeyFromToken(passKey) : localStorage.getItem(`${slug}_PASS`) ?? '');
    const plaintext = new GCM(new AES(key)).open(fromBase64(parts[1]), fromBase64(parts[2]));
    if (!plaintext) {
      throw new Error('Note authentication failed');
    }
    return decoder.decode(plaintext);
  }
}
