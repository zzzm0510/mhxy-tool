# mhxy-tool

《梦幻西游》电脑版钟馗捉鬼小鬼地图范围工具。基于 Vue 3 + Vite 的纯前端项目，本地运行，无需后端。

## 功能

- 内置 11 张小鬼地图，使用平铺按钮切换。
- 单个输入框按 `X.Y` 输入坐标，例如 `127.121`，按 Enter 生成范围。
- 点击地图直接取点并生成范围，坐标自动回填为 `X.Y`。
- 鼠标悬停地图时，在光标旁实时显示对应的 X/Y 坐标。
- 固定展示 X、Y 各 ±50 的方形搜索范围，靠近地图边缘时自动裁切。
- 支持授权选择游戏窗口，持续识别色盲模式下的黄色任务地图与坐标，连续两帧一致后自动定位。
- 页面采用上下紧凑布局，适合较小窗口。

## 使用

首次运行需要 Node.js。安装依赖并启动开发服务器：

```bash
npm install
npm run dev
```

然后使用 Chrome 或 Edge 访问 `http://127.0.0.1:4173/`。依赖安装后，日常运行无需联网。

生产构建与本地预览：

```bash
npm run build
npm run preview
```

`dist/` 为静态构建产物，需要通过本地 HTTP 服务访问，不再以双击 HTML 作为入口。

详细操作见 [使用说明](./使用说明.md)。

自动识别首版要求：800×600 游戏客户区、宋体、非大字体、Windows 缩放 100%、开启色盲模式，并将钟馗抓鬼任务置于追踪栏首条。识别过程全部在本地浏览器中完成。

## 目录

```text
index.html                  Vite 页面入口
src/App.vue                 页面状态与交互编排
src/components/             地图按钮、坐标输入和地图组件
src/composables/            窗口捕获与持续识别生命周期
src/recognition/            黄色提取、模板匹配和稳定确认
src/config/maps.js          地图配置
src/utils/geometry.js       坐标解析、范围计算与点击换算
src/styles.css              页面样式
assets/maps/                本地地图素材，构建时复制到 dist/maps
assets/templates/           地图名称与数字模板
assets/vendor/              本地 OpenCV.js 及许可证
tests/                      Vitest 与浏览器集成测试
vite.config.js              Vite 配置
```

## 验证

```bash
npm test
```

无游戏环境下，可通过 `tests/browser/recognition.html` 验证识别引擎，或使用 `tests/browser/mock-game.html` 作为模拟窗口验证完整捕获流程；详细步骤见使用说明。

## 地图数据

地图素材来源、图片尺寸和有效边界见 [素材来源记录](./assets/map-sources.md)。当前边界采用与底图同源工具的公开配置，尚未在游戏内逐图实测，配置中保留 `calibrated: false` 标记。

识别模板与 OpenCV.js 来源见 [识别资源记录](./assets/recognition-sources.md)。

设计过程见 [需求文档](./小鬼地图范围工具-需求文档.md)和 [开发文档](./小鬼地图范围工具-开发文档.md)。
