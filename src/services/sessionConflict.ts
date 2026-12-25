/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 25/12/2026
 * @description Signals that this session was replaced by a sign-in on another device.
 */
export const OTHER_DEVICE_MESSAGE = 'This account was signed in on another device.';
export const SESSION_CONFLICT_EVENT = 'chit-session-elsewhere';

export const isOtherDeviceSession = (error: unknown) => {
  const message = String(
    (error as { response?: { data?: { message?: string } } })?.response?.data?.message ?? ''
  );
  return message === OTHER_DEVICE_MESSAGE || /another device/i.test(message);
};

export const notifyOtherDeviceSession = () => {
  window.dispatchEvent(new Event(SESSION_CONFLICT_EVENT));
};
