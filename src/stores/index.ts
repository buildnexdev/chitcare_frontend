/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the stores.
 */
import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
  },
});

/*
 * This function is used to define the RootState type.
*/
export type RootState = ReturnType<typeof store.getState>;

/*
 * This function is used to define the AppDispatch type.
*/
export type AppDispatch = typeof store.dispatch;
