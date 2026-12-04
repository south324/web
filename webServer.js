// 极简静态服务器：把当前目录当作静态站点提供，用于本地查看构建结果。
// 运行：node webServer.js  →  浏览器打开 http://localhost:3000
const express = require('express');

const app = express();
const port = 3000;

app.use(express.static(__dirname));

app.listen(port, () => {
  console.log(`算法可视化平台已启动：http://localhost:${port}`);
});
