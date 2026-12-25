export const FY_KEY = 'chitsolution-active-fy-id';
export const COMPANY_KEY = 'chitsolution-active-company-id';
const SESSION_READY_KEY = 'chit-session-ready';

export const isSessionSetupComplete = (token: string | null) =>
  Boolean(token && localStorage.getItem(SESSION_READY_KEY) === token);

export const markSessionSetupComplete = (token: string) => {
  localStorage.setItem(SESSION_READY_KEY, token);
};

export const clearSessionSetup = () => {
  localStorage.removeItem(SESSION_READY_KEY);
};
