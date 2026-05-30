// pages/_app.js
import React from 'react';
// import 'antd/dist/antd.css'; // 添加 Ant Design 样式
import '../styles/globals.css'; // 保持您的全局样式文件

function MyApp({ Component, pageProps }) {
  return (
    <Component {...pageProps} />
  );
}

export default MyApp;
