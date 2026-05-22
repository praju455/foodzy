/**
 * A simple module that holds the Clerk getToken function.
 * It is initialized by <ClerkTokenProvider> in App.tsx, then used by axiosInstance.ts.
 */
let _getToken: (() => Promise<string | null>) | null = null;

export const setGetToken = (fn: () => Promise<string | null>) => {
  _getToken = fn;
};

export const getToken = async (): Promise<string | null> => {
  if (_getToken) return _getToken();
  return null;
};
