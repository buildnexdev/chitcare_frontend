/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the app menu for the config.
 */
export type {
  AppMenuLeaf,
  AppMenuNode,
  AppMenuSection,
} from '../constants/appMenu';

export {
  appMenu,
  flattenMenuLeaves,
  menuLeaves,
  pathMatchesLeaf,
  findMenuLeaf,
  findMenuSection,
  findMenuParentLabel,
} from '../constants/appMenu';