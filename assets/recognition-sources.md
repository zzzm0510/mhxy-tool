# 识别资源来源记录

## 地图名称与数字模板

- 来源项目：[yuanci1996/menghuan_ocr](https://github.com/yuanci1996/menghuan_ocr)。
- 文件目录：`src/static/images/key/`。
- 使用内容：11 个地图名称模板、数字 0–9、坐标逗号模板 `dh.png`。
- 本地目录：`assets/templates/`。
- 适配方式：参考其颜色提取与模板匹配思路，浏览器实现、坐标结构筛选、稳定确认和捕获生命周期由本项目实现。
- 授权记录：检索时原仓库未提供可读取的独立 LICENSE 文件，模板已逐项记录来源；如调整分发方式，应复核原项目授权。

## OpenCV.js

- 浏览器脚本：[TechStark/opencv-js](https://github.com/TechStark/opencv-js) `dist/opencv.js`。
- 对应 npm 版本：`@techstark/opencv-js 5.0.0-release.1`。
- 本地文件：`assets/vendor/opencv.js`。
- 许可证：Apache-2.0，全文保存为 `assets/vendor/OPENCV-LICENSE`。
- SHA-256：`B873C8211421DA7B9BF41AE157A923F05A46A0B8D3E5904C44C6F3AD6D39A1BD`，与 npm 包内文件一致。

## 测试画面

- 黄色样例：上述参考项目的 `readme/task.jpg`，本地转换为 `tests/fixtures/task-yellow-aolai.png`，预期结果为傲来国 `17.86`。
- 红字反向样例：[NGA 抓鬼工具公开截图](https://s3.nga.cc/attachments/mon_202511/16/-5o656XhjSLDhKEt.png) 的任务栏裁剪，仅用于验证黄色模式不会误报。
- 朱紫国样例：[梦幻西游沙梨工具站](https://pyrustool.chat/web/ghost/auto)说明页公开截图，裁剪为 `task-yellow-zzg.png`，并按模拟窗口尺寸生成 `task-yellow-zzg-mock.png`；预期结果为朱紫国 `82.99`。
- 800×600 测试图：以[官方论坛 800×600 游戏截图](https://xyq.netease.com/thread-7623147-1-1.html)为底图，移除底部信息条；`task-yellow-zzg-clean.png` 是去除上一任务残留行的干净任务素材，将其嵌入右侧第一条任务位置后生成 `tests/fixtures/mhxy-test-800x600.png`。
- 浏览器捕获回归图：`tests/fixtures/captured-task-browser.png` 来自用户提供的诊断页面截图，仅截取程序实际识别的 166×72 小区域，预期结果为朱紫国 `82.99`。
- 测试画面不进入正常产品界面；浏览器集成入口位于 `tests/browser/recognition.html`，不参与生产构建。
