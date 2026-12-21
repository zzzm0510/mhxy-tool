# 地图素材来源与配置记录

- 整理日期：2026-12-21
- 用途：本地个人使用的小鬼地图范围工具
- 素材入口：[梦幻攻略图鉴 · 大小鬼省眼](https://mhgltj.com/tools/ghostfinder)
- 图片服务器：`https://mhxy-guides-1433304991.cos.ap-guangzhou.myqcloud.com/assets/ghost-maps`
- 边界配置：采用与底图同源工具公开脚本中的有效边界，减少图片与坐标配置来自不同版本造成的偏差。
- 校准状态：11 张地图均已检查图片内容与名称对应，但尚未在游戏内通过已知坐标点实测，统一标记为 `calibrated: false`。

| 地图 | 本地文件 | 原始图片 | 像素尺寸 | 有效边界 maxX × maxY | 备注 |
|---|---|---|---:|---:|---|
| 建邺城 | `og_jianye_new.jpg` | [原图](https://mhxy-guides-1433304991.cos.ap-guangzhou.myqcloud.com/assets/ghost-maps/og_jianye_new.jpg) | 1920×960 | 288×144 | 图片与配置同源，待实测 |
| 傲来国 | `og_aolaiguo_new.jpg` | [原图](https://mhxy-guides-1433304991.cos.ap-guangzhou.myqcloud.com/assets/ghost-maps/og_aolaiguo_new.jpg) | 1920×1296 | 220×147 | 其他公开资料存在约 220×150 的记法 |
| 女儿村 | `og_nvercun.png` | [原图](https://mhxy-guides-1433304991.cos.ap-guangzhou.myqcloud.com/assets/ghost-maps/og_nvercun.png) | 864×972 | 127×143 | 其他公开资料存在约 130×145 的记法 |
| 江南野外 | `og_jiangnanyewai.png` | [原图](https://mhxy-guides-1433304991.cos.ap-guangzhou.myqcloud.com/assets/ghost-maps/og_jiangnanyewai.png) | 1600×1200 | 159×119 | 对应常见约数 160×120 |
| 普陀山 | `og_putuoshan.png` | [原图](https://mhxy-guides-1433304991.cos.ap-guangzhou.myqcloud.com/assets/ghost-maps/og_putuoshan.png) | 845×631 | 95×71 | 另一公开配置为 95×72 |
| 五庄观 | `og_wuzhuangguan.png` | [原图](https://mhxy-guides-1433304991.cos.ap-guangzhou.myqcloud.com/assets/ghost-maps/og_wuzhuangguan.png) | 1002×741 | 99×74 | 对应常见约数 100×75 |
| 西梁女国 | `og_xiliangnvguo.png` | [原图](https://mhxy-guides-1433304991.cos.ap-guangzhou.myqcloud.com/assets/ghost-maps/og_xiliangnvguo.png) | 585×452 | 163×123 | 公开资料存在 163×124、约 165×125 的记法 |
| 宝象国 | `og_baoxiangguo.png` | [原图](https://mhxy-guides-1433304991.cos.ap-guangzhou.myqcloud.com/assets/ghost-maps/og_baoxiangguo.png) | 866×650 | 159×119 | 对应常见约数 160×120 |
| 朱紫国 | `og_zhuziguo.png` | [原图](https://mhxy-guides-1433304991.cos.ap-guangzhou.myqcloud.com/assets/ghost-maps/og_zhuziguo.png) | 691×441 | 191×119 | 其他公开资料存在约 190×120 的记法 |
| 大唐境外 | `og_datangjingwai.png` | [原图](https://mhxy-guides-1433304991.cos.ap-guangzhou.myqcloud.com/assets/ghost-maps/og_datangjingwai.png) | 854×160 | 638×118 | 对应常见约数 640×120 |
| 长寿村 | `og_changshoucun.png` | [原图](https://mhxy-guides-1433304991.cos.ap-guangzhou.myqcloud.com/assets/ghost-maps/og_changshoucun.png) | 427×554 | 159×209 | 对应常见约数 160×210 |

## 后续校准记录格式

每张地图完成游戏内验证后，建议补充：验证日期、游戏版本或维护日期、已知坐标点、图片预期位置、实际偏差、最终 `maxX/maxY` 以及验证人。未经验证时不要仅因图片比例吻合就将 `calibrated` 改为 `true`。
