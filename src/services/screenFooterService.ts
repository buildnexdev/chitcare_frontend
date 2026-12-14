/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the screen footer service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the ScreenFooterCatalogModule type.
*/
export type ScreenFooterCatalogModule = {
  moduleKey: string;
  moduleName: string;
  subModules: Array<{
    subModule: string;
    screens: Array<{ screenKey: string; screenName: string }>;
  }>;
};

/*
 * This function is used to define the ScreenFooterRow type.
*/
export type ScreenFooterRow = {
  screenFooterId?: number;
  moduleKey: string;
  moduleName: string;
  subModule: string;
  screenKey: string;
  screenName: string;
  footerText: string;
  selected: boolean;
};

export const screenFooterApi = {
  catalog: () =>
    api
      .get('/screen-footers/catalog')
      .then((r) => unwrapApiData<ScreenFooterCatalogModule[]>(r.data)),

  list: (moduleKey: string, subModule: string) =>
    api
      .get('/screen-footers', { params: { moduleKey, subModule } })
      .then((r) => unwrapApiData<ScreenFooterRow[]>(r.data)),

  saveBulk: (payload: {
    moduleKey: string;
    moduleName: string;
    subModule: string;
    items: Array<{
      screenKey: string;
      screenName: string;
      footerText: string;
      selected: boolean;
    }>;
  }) => api.put('/screen-footers/bulk', payload).then((r) => unwrapApiData(r.data)),
};
