import api from '../../services/apiClient';
import { getApiMessage, unwrapApiData } from '../../services/apiEnvelope';

const toBuffer = (value: string) => {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (value.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
};

const toBase64Url = (buffer: ArrayBuffer) => {
  const bytes = new Uint8Array(buffer);
  let text = '';
  bytes.forEach((byte) => {
    text += String.fromCharCode(byte);
  });
  return btoa(text).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
};

export const biometricSupported = async () => {
  if (typeof window === 'undefined' || !window.PublicKeyCredential) return false;
  try {
    return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
};

type RegisterOptions = {
  challengeId: string;
  challenge: string;
  rp: { name: string; id: string };
  user: { id: string; name: string; displayName: string };
  pubKeyCredParams: PublicKeyCredentialParameters[];
  timeout: number;
  attestation: AttestationConveyancePreference;
  authenticatorSelection: AuthenticatorSelectionCriteria;
  excludeCredentials: { type: 'public-key'; id: string }[];
};

type LoginOptions = {
  challengeId: string;
  challenge: string;
  rpId: string;
  timeout: number;
  userVerification: UserVerificationRequirement;
};

const apiOrDeviceError = (error: unknown, fallback: string): never => {
  if (
    error instanceof DOMException ||
    (error instanceof Error &&
      (error.name === 'NotAllowedError' || error.name === 'InvalidStateError' || error.name === 'NotSupportedError'))
  ) {
    throw error;
  }
  throw new Error(getApiMessage(error, error instanceof Error ? error.message : fallback));
};

export async function registerBiometric() {
  try {
    const { data } = await api.post('/auth/biometric/register/options', {});
    const options = unwrapApiData<RegisterOptions>(data);
    const credential = (await navigator.credentials.create({
      publicKey: {
        challenge: toBuffer(options.challenge),
        rp: options.rp,
        user: {
          id: toBuffer(options.user.id),
          name: options.user.name,
          displayName: options.user.displayName,
        },
        pubKeyCredParams: options.pubKeyCredParams,
        timeout: options.timeout,
        attestation: options.attestation,
        authenticatorSelection: options.authenticatorSelection,
        excludeCredentials: options.excludeCredentials.map((item) => ({
          type: 'public-key',
          id: toBuffer(item.id),
        })),
      },
    })) as PublicKeyCredential | null;

    if (!credential) throw new Error('Fingerprint registration was cancelled.');
    const response = credential.response as AuthenticatorAttestationResponse;
    await api.post('/auth/biometric/register/verify', {
      challengeId: options.challengeId,
      id: credential.id,
      clientDataJSON: toBase64Url(response.clientDataJSON),
      attestationObject: toBase64Url(response.attestationObject),
      transports: typeof response.getTransports === 'function' ? response.getTransports() : [],
    });
    localStorage.setItem('chit-biometric', '1');
    localStorage.setItem('chit-biometric-id', credential.id);
  } catch (error) {
    apiOrDeviceError(error, 'Could not enable fingerprint sign-in.');
  }
}

export async function loginWithBiometric(): Promise<{
  token: string;
  refreshToken?: string;
  user: unknown;
}> {
  try {
    const { data } = await api.post('/auth/biometric/login/options', {});
    const options = unwrapApiData<LoginOptions>(data);
    const savedId = localStorage.getItem('chit-biometric-id');
    const requestAssertion = (credentialId: string | null) =>
      navigator.credentials.get({
        publicKey: {
          challenge: toBuffer(options.challenge),
          rpId: options.rpId,
          timeout: options.timeout,
          userVerification: options.userVerification,
          allowCredentials: credentialId
            ? [{ type: 'public-key', id: toBuffer(credentialId), transports: ['internal'] }]
            : undefined,
        },
      }) as Promise<PublicKeyCredential | null>;

    let assertion: PublicKeyCredential | null = null;
    try {
      assertion = await requestAssertion(savedId);
    } catch (error) {
      if (!savedId || !(error instanceof Error) || error.name !== 'NotAllowedError') throw error;
      assertion = await requestAssertion(null);
    }

    if (!assertion) throw new Error('Fingerprint sign-in was cancelled.');
    localStorage.setItem('chit-biometric', '1');
    localStorage.setItem('chit-biometric-id', assertion.id);
    const response = assertion.response as AuthenticatorAssertionResponse;
    const verified = await api.post('/auth/biometric/login/verify', {
      challengeId: options.challengeId,
      id: assertion.id,
      clientDataJSON: toBase64Url(response.clientDataJSON),
      authenticatorData: toBase64Url(response.authenticatorData),
      signature: toBase64Url(response.signature),
    });
    return unwrapApiData<{
      token: string;
      refreshToken?: string;
      user: unknown;
    }>(verified.data);
  } catch (error) {
    apiOrDeviceError(error, 'Fingerprint sign-in failed.');
    throw error;
  }
}
