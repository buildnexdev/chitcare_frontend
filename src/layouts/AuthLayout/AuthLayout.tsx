/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the auth layout for the layouts auth layout.
 */
import type { ReactNode } from 'react';

/*
 * This function is used to define the AuthLayoutProps type.
*/
type AuthLayoutProps = {
  children: ReactNode;
};

/*
 * This function is used to define the AuthLayout type.
*/
export default function AuthLayout({ children }: AuthLayoutProps) {
  return <>{children}</>;
}
