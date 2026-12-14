/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the pos service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the PosAgentRecord type.
*/
export type PosAgentRecord = {
  agentId: number;
  agentCode: string;
  agentName: string;
  isStaff?: boolean;
};

/*
 * This function is used to define the PosDownloadPayload type.
*/
export type PosDownloadPayload = {
  generatedAt: string;
  branchId: number;
  agent: { agentId: number; agentCode: string; agentName: string };
  outstanding: unknown[];
};

export const posApi = {
  listAgents: (branchId: number) =>
    api
      .get('/pos/agents', { params: { branchId } })
      .then((r) => unwrapApiData<PosAgentRecord[]>(r.data)),

  fetchOutstanding: async (branchId: number, agentId: number) => {
    const response = await api.post(
      '/pos/download',
      { branchId, agentId },
      { responseType: 'blob' }
    );
    return JSON.parse(await (response.data as Blob).text()) as PosDownloadPayload;
  },

  downloadOutstanding: async (branchId: number, agentId: number) => {
    const response = await api.post(
      '/pos/download',
      { branchId, agentId },
      { responseType: 'blob' }
    );
    const blob = response.data as Blob;
    const url = window.URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `pos-outstanding-${agentId}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.URL.revokeObjectURL(url);
  },

  uploadData: (params: {
    branchId?: number;
    agentId?: number;
    fileName: string;
    content: string;
  }) =>
    api
      .post('/pos/upload', {
        branchId: params.branchId,
        agentId: params.agentId,
        fileName: params.fileName,
        content: params.content,
      })
      .then((r) => unwrapApiData<{ uploadId: number; fileName: string; filePath: string }>(r.data)),
};

/*
 * This function is used to define the fileToBase64 type.
*/
export const fileToBase64 = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result ?? '');
      const base64 = result.includes(',') ? result.split(',')[1] ?? '' : result;
      resolve(base64);
    };
    reader.onerror = () => reject(reader.error ?? new Error('Unable to read file.'));
    reader.readAsDataURL(file);
  });