import type { ThemeConfig } from 'antd';
import { theme } from 'antd';

export const adminTheme: ThemeConfig = {
  algorithm: theme.defaultAlgorithm,
  token: {
    colorPrimary: '#1f6feb',
    colorSuccess: '#1d8f5a',
    colorWarning: '#c98a11',
    borderRadius: 12,
    fontFamily: '"Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif'
  },
  components: {
    Layout: {
      bodyBg: 'transparent',
      siderBg: 'rgba(255, 255, 255, 0.9)',
      headerBg: 'transparent'
    },
    Menu: {
      itemBg: 'transparent',
      itemBorderRadius: 10,
      itemSelectedBg: 'rgba(31, 111, 235, 0.12)',
      itemSelectedColor: '#1f6feb'
    },
    Card: {
      borderRadiusLG: 16
    }
  }
};
