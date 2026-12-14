/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the api envelope for the services.
 */
/*
 * This function is used to define the ApiStatusCode type.
*/
export type ApiStatusCode = 100 | 101 | 102 | 103 | 104 | 105 | 106 | 107 | 111;

/*
 * This function is used to define the ApiEnvelope type.
*/
export type ApiEnvelope<T = unknown> = {
  status: ApiStatusCode;
  message: string;
  data: T;
};

export const unwrapApiData = <T>(payload: unknown): T => {
  if (
    payload &&
    typeof payload === 'object' &&
    'status' in payload &&
    'data' in payload &&
    'message' in payload
  ) {
    return (payload as ApiEnvelope<T>).data;
  }
  return payload as T;
};

/*
 * This function is used to define the getApiMessage type.
*/
export const getApiMessage = (error: unknown, fallback = 'Request failed.'): string => {
  const responseData = (error as { response?: { data?: { message?: string; error?: string } } })
    ?.response?.data;
  return responseData?.message ?? responseData?.error ?? fallback;
};
