/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 23/12/2026
 * @description Preview the next unique entry code.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

export type UniqueCodePreview = {
  entity: string;
  label: string;
  code: string;
};

export const uniqueCodeApi = {
  next: (entity: string) =>
    api
      .get('/unique-codes/next', { params: { entity } })
      .then((response) => unwrapApiData<UniqueCodePreview>(response.data)),
  record: (entity: string, id: number) =>
    api
      .get('/unique-codes/record', { params: { entity, id } })
      .then((response) => unwrapApiData<UniqueCodePreview>(response.data)),
};
