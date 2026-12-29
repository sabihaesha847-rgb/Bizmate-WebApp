/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {BrowserRouter} from 'react-router-dom';
import {ToastContainer} from './components/ToastContainer';
import {useWorkspace, WorkspaceProvider} from './hooks/useWorkspace';
import {AppRoutes} from './routes/AppRoutes';

function ToastBridge() {
  const {toasts, dismissToast} = useWorkspace();
  return <ToastContainer toasts={toasts} onDismiss={dismissToast} />;
}

export default function App() {
  return (
    <BrowserRouter>
      <WorkspaceProvider>
        <AppRoutes />
        <ToastBridge />
      </WorkspaceProvider>
    </BrowserRouter>
  );
}
