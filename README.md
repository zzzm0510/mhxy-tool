# mhxy-tool

《梦幻西游》电脑版钟馗捉鬼小鬼地图范围工具。纯静态 HTML，本地离线使用，无需后端或安装依赖。

## 功能

- 内置 11 张小鬼地图，使用平铺按钮切换。
- 单个输入框按 `X.Y` 输入坐标，例如 `127.121`，按 Enter 生成范围。
- 点击地图直接取点并生成范围，坐标自动回填为 `X.Y`。
- 鼠标悬停地图时，在光标旁实时显示对应的 X/Y 坐标。
- 固定展示 X、Y 各 ±50 的方形搜索范围，靠近地图边缘时自动裁切。
- 页面采用上下紧凑布局，适合较小窗口。

## 使用

直接双击 `index.html`，使用 Chrome 或 Edge 打开。地图、Vue 和全部脚本均已保存在本地，运行时无需联网。

若浏览器限制本地文件，可在项目目录运行：

```bash
python -m http.server 4173 --bind 127.0.0.1
```

然后访问 `http://127.0.0.1:4173/index.html`。

详细操作见 [使用说明](./使用说明.md)。

## 目录

```text
index.html       页面入口
styles.css       页面样式
app.js           Vue 状态与交互
geometry.js      坐标解析、范围计算与点击换算
maps.js          地图配置
assets/maps/     本地地图素材
tests/           Node.js 内置测试
vendor/          本地 Vue 生产版及许可证
```

## 验证

安装 Node.js 后可运行：

```bash
node --test tests/geometry.test.js tests/maps.test.js
```

## 地图数据

地图素材来源、图片尺寸和有效边界见 [素材来源记录](./assets/map-sources.md)。当前边界采用与底图同源工具的公开配置，尚未在游戏内逐图实测，配置中保留 `calibrated: false` 标记。

设计过程见 [需求文档](./小鬼地图范围工具-需求文档.md)和 [开发文档](./小鬼地图范围工具-开发文档.md)。
