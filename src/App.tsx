/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the app.
 */
import { NotificationHost } from './components/ui';
import AppRoutes from './routes';

/*
 * This function is used to define the App type.
*/
export default function App() {
  return (
    <>
      <AppRoutes />
      <NotificationHost />
    </>
  );
}
