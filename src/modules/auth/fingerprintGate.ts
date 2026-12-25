const FINGERPRINT_KEY = 'chit-fingerprint-ok';

export const isFingerprintComplete = (token: string | null) =>
  Boolean(token && sessionStorage.getItem(FINGERPRINT_KEY) === token);

export const markFingerprintComplete = (token: string) => {
  sessionStorage.setItem(FINGERPRINT_KEY, token);
};

export const clearFingerprintGate = () => {
  sessionStorage.removeItem(FINGERPRINT_KEY);
};
