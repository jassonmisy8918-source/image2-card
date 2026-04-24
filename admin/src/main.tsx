import React from 'react';
import ReactDOM from 'react-dom/client';
import { ConfigProvider } from 'antd';

import App from './App';
import { adminTheme } from './styles/theme';
import './styles/index.css';
import 'antd/dist/reset.css';

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <ConfigProvider theme={adminTheme}>
      <App />
    </ConfigProvider>
  </React.StrictMode>
);
