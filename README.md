<p align="center">
  <img src="logo.png" alt="仰观 logo" width="120">
</p>

# 仰观 · 实时星图（uni-app x 支付宝小程序版）

> 举起手机，看见头顶真实的星空 —— 恒星、星座、日月行星、银河与二十八宿，随设备姿态实时对齐。

把 `https://github.com/github-user112/yangguan`（原小米浏览器 Vibe Coding 大赛参赛作品：纯前端静态星图）**原生移植为 uni-app x 项目**，目标平台是**支付宝小程序**。

- 框架：**uni-app x**（`.uvue` + Vue3 + TS/JS），HBuilderX 5.31+ 支持编译支付宝小程序；本项目用 5.34 编译成功。
- 后端：**无**。零联网请求、零账号，不需要 uniCloud / 域名 / 服务器。
- 数据：**1627 颗恒星 + 88 星座 + 110 梅西耶天体 + 银河五层轮廓 + 二十八宿/三垣** 全部保留；天文解算沿用 `astronomy-engine`（MIT）。
- 功能：全屏星图、图层开关、点星详情、搜索、星轨延时、出生那天的星空、分享卡。

> **状态**：源码与 `build/mp-alipay` 产物均已编译通过；1.0.0 / 1.0.1 / 1.0.2 / 1.0.3 已通过 HBuilderX CLI 上传至支付宝开放平台（1.0.3 日志：`上传项目到支付宝平台成功`）。真机 Canvas/传感器表现仍需在支付宝端验证，姿态系数见 `lib/orientation.js` 的 `SENSOR_TUNE`。
>
> **H5**：已补 `index.html` 与 `package.json`，`cli launch web --compile true` 可完成 H5 编译；Linux CLI 会在编译后自动停掉 dev server，`publish h5` 需要 DCloud 登录，因此本环境用编译后的真实 ACSS 做静态截图验证布局。底部按钮曾因 `.chips` 继承 uni-app x 默认的 `flex-direction: column` 而竖排，已改为 `row` 并在 1.0.3 中修复。

---

## 目录结构

```
yangguan-uniappx/
├─ App.uvue                 应用入口
├─ main.uts                 Vue 初始化
├─ manifest.json            应用配置；填 mp-alipay.appid
├─ pages.json               页面路由与窗口样式
├─ uni.scss
├─ pages/index/index.uvue   主页面（模板 + 交互 + 样式）
├─ lib/
│  ├─ astronomy.js          原 vendor/astronomy.js，UMD → ESM
│  ├─ skydata.js            原 data/bundle.js（window.SKYDATA）→ ESM
│  ├─ data.js               数据展开/预计算向量（原 js/data.js）
│  ├─ astro.js              恒星时/赤道→地平/日月行星（原 js/astro.js）
│  ├─ sky.js                Canvas 2D 渲染器（原 js/sky.js，已去 DOM）
│  ├─ orientation.js        设备姿态适配：罗盘 + 加速度计
│  └─ controller.js         状态机与业务逻辑（原 js/main.js）
├─ docs/THIRD_PARTY.md      数据与第三方库许可
└─ README.md
```

原始网页源码仍保留在仓库 `github-user112/yangguan`，本工程是**新目录**，没有修改原仓库，也不影响原小米大赛投稿（`yangguan.zip` + `cover.png`）。

---

## 主要移植改动

| 原网页 | uni-app x 支付宝小程序 |
|---|---|
| `window.SKYDATA` / `window.Astro` / `window.SkyRenderer` 全局变量 | ESM `import/export` |
| `document.getElementById` / `innerHTML` / DOM 事件 | `.uvue` 模板 + `reactive` 状态 + `@click/@input/@touch*` |
| `window.DeviceOrientationEvent` + `deviceorientationabsolute` | `uni.onCompassChange` + `uni.onAccelerometerChange`（uni-app x 无 deviceorientation 跨平台 API）；见 `lib/orientation.js` 顶部 `SENSOR_TUNE` |
| `navigator.geolocation` | `uni.getLocation`（`type: 'gcj02'`） |
| `document.createElement('canvas')` 做星点精灵/星轨离屏画布 | 星点用 `arc + lighter` 直接绘制；星轨改为内存线段缓存（上限 7000 段） |
| `requestAnimationFrame` | `CanvasContext.requestAnimationFrame`（不可用时回退 `setTimeout`） |
| `canvas.getContext('2d')` 同步 | `uni.createCanvasContextAsync`，**支付宝端在 canvas 的 `@ready` 中调用，且不传 `component`**；高清屏尺寸用 `createSelectorQuery` 量布局后设置 `canvas.width/height` |
| `Share.make()` 用 `toDataURL` + DOM `<img>` | 简化为独立 `shareCanvas` 绘制文字 → `uni.canvasToTempFilePath` → `uni.previewImage`（长按保存） |
| `localStorage` 记住引导/生日 | 未接入本地持久化（引导每次显示）；可按需用 `uni.setStorageSync` 补回 |

### 功能清单

- ✅ 全屏 Canvas 星图、固定步长/解耦渲染（沿用原算法）
- ✅ 七个图层开关：银河 / 星座 / 星名 / 日月行星 / 深空 / 星官 / 地平
- ✅ 拖动环顾、双指缩放、点击拾取天体看详情（中文名/星等/方位/科普）
- ✅ 罗盘 + 加速度计跟随；无传感器 1.6 秒后自动降级到拖动模式；锁定/跟随切换
- ✅ 12 城市 + 时间快捷切换 + 视角滑块；`uni.getLocation` 定位（拒绝则回落北京）
- ✅ 搜索（含「北极星 → 勾陈一」别名）
- ✅ 星轨延时（轻量线段缓存，可调速/暂停/重拍/退出）
- ✅ 出生那天星空（日期/时间/地点 → 月相、行星、摘要），简化版
- ⚠️ 分享卡：简化文字版，需真机确认 `canvasToTempFilePath` + `previewImage` 在支付宝端可用
- ⚠️ 姿态精度：`SENSOR_TUNE` 三个系数需真机校准（画面上下颠倒/左右反向时调整）
- ❌ 未做：原版 `cover.png` 1080×1440 完整排版分享图、`debug` 参数浮层、引导/生日本地持久化、web-view 回退方案

---

## 算法层测试（2026-11-27 本机实测通过）

`test/algo.test.mjs` 用纯 Node 验证移植后的天文解算与星表，**不依赖 HBuilderX / 支付宝开发者工具**，可在任何有 Node 的环境跑：

```bash
node test/algo.test.mjs
```

当前 **30 项全部通过**，覆盖：

- **星表完整性**：1627 恒星 / 88 星座 / 110 梅西耶 / 28 宿 / 3 垣；全部赤道向量为单位长度（否则投影会整体缩放）；最亮星为天狼星；HIP 与中英文名索引可用
- **恒星时**：与 astronomy-engine 的 `SiderealTime()` 交叉一致；过一个恒星日（86164.09 s）后复归，漂移 < 0.01°
- **赤道→地平**：自写旋转矩阵与官方 `Horizon()` 在**无折射模式**下高度角/方位角误差 < 0.02°；天极高度角精确等于观测纬度 39.9042°
- **日月行星**：7 个天体齐全；北京当地正午太阳高度角落在 27~31°、方位角接近正南；午夜太阳在地平线下；月相角度与照亮比例有效
- **换观测地**：悉尼（-33.87°）看不到北极星，高度角为负，`setLocation` 生效

已知数据源特征（非缺陷）：山案座（Men）最亮星 α Men = 5.08 等，被星表 5.0 等阈值截断，故关联不到星点；星座连线取自独立的 `lines` 数组，渲染不受影响。

---

## 构建状态（2026-11-27 已实测）

已在 amd1（Ubuntu x86_64，`10.0.0.142`）用 **HBuilderX 5.34.2026102909** 成功编译：

```bash
cd /home/ubuntu/workspace/HBuilderX-5.34
./cli open                         # 先启动 HBuilderX 服务
./cli project open --path /home/ubuntu/workspace/yangguan-uniappx
./cli publish --platform mp-alipay --project yangguan-uniappx
```

输出：`unpackage/dist/build/mp-alipay`（18 个文件，约 684KB）。编译器日志显示 **「Compiler version: 5.34（uni-app x）VDOM模式」**，即按 uni-app x 编译；CLI 的 `project list` 显示标签为 `UniApp_VUE`，但实际编译走的是 uni-app x，不影响产物。

已把产物拷回本机：

- 目录：`/home/opc/workspace/yangguan-uniappx/build/mp-alipay`
- 压缩包：`/home/opc/workspace/yangguan-uniappx/build/mp-alipay.zip`

产物结构为支付宝小程序标准工程：`app.json` / `app.js` / `app.acss` / `pages/index/index.axml|js|acss|json` / `mini.project.json`，并包含 `lib/*.js`（星表 + 天文库 + 渲染器）。编译期警告 `Not found alipayMiniApp developer tools` 只影响“打开开发者工具预览”；上传可用 CLI + 开发工具密钥完成，无需该工具。

`manifest.json` → `mp-alipay.appid` 已填为 `2021007124619500` 并重新编译；产物 `mini.project.json` 中已写入该 AppID。

2026-11-27 04:38 已用 HBuilderX CLI 上传成功（版本 `1.0.0`，描述「仰观·实时星图」）：日志 `上传项目到支付宝平台成功`。这只是**开发版**上传，提审/发布仍需在支付宝开放平台网页端完成。上传用的开发工具密钥文件已在上传后立即从本机与 amd1 删除；建议你在开放平台把该密钥删除并轮换（曾在对话中明文传输过）。

2026-11-27 04:45 针对真机「底部按钮错位」做了防御性修正：顶栏/提示/chips/星轨条/详情卡/引导/Toast 改用 `position: fixed`，底部间距叠加 `--uni-safe-area-inset-bottom`，按钮显式 `width:auto; flex-shrink:0`，chips 容器 `white-space:nowrap` + `width:max-content`，详情卡 `max-height:62vh`。已重新编译成功并更新 `build/mp-alipay`。用编译后的真实 ACSS 在 Chromium 中按小程序 `<view>` 模型静态复现，布局正常；若真机仍错位，需要截图才能进一步定位（本环境没有支付宝开发者工具/模拟器）。

上传记录：04:50 首次上传 `socket hang up`；04:51 重试无报错输出（很可能已受理）；04:53 / 04:55 再次重试均报 `版本正在生成中(ErrorCode: alipayClient.FailedToPublish)`，说明支付宝侧版本 1.0.1 已生成中、无需重复上传。请到开放平台「版本管理」确认 1.0.1 是否出现；若几分钟后仍没有，再让我重试。

上传密钥按用户要求保存在工程外：本机 `/home/opc/.config/alipay-upload/config.json`、amd1 `/home/ubuntu/.config/alipay-upload/config.json`，权限均为 600；长期不用时建议在开放平台轮换。

1.0.2 上传：05:06 首次请求在上传阶段卡住（本地 5 分钟超时杀掉进程），05:11 重试报 `版本正在生成中(ErrorCode: alipayClient.FailedToPublish)`，说明 1.0.2 已被受理并在支付宝侧生成版本；请到「版本管理」确认，生成完成后再提审。

### 1.0.2 UI 调整

- 底部 9 个图层 chip 收敛为 3 个按钮：`图层` / `星轨` / `出生星空`；点「图层」打开面板统一开关 7 个图层。
- 出生星空改用平台原生 `picker mode="date"` / `mode="time"` / 城市 picker；支付宝日期 change 返回 `2026/10/11` 格式，代码会归一化为 `2026-10-11`；结果页改为卡片式（日期 / 月相 / 照亮比例 + 摘要 + 操作按钮）。
- 引导文案改为明确说明「开始后请求定位授权」「平台会启用方向传感器」。

### 权限说明（为什么没有 `uni.authorize`）

- **定位**：`manifest.json → mp-alipay.requiredPrivateInfos: ["getLocation"]` 和 `permission.scope.userLocation.desc` 已声明，编译产物 `app.json` 里能看到。uni-app x **没有 `uni.authorize` API**，定位授权由 `uni.getLocation` 自身触发；`startExperience` 里已改为**非静默调用**并把成功/失败用 toast 提示给用户。
- **方向传感器**：支付宝小程序没有独立的「罗盘/加速度计」授权 scope，uni-app x 也未提供对应授权 API。`startCompass` / `startAccelerometer` 在用户点击「开始观星」这个手势之后调用，由平台按需启用；若无传感器数据，1.6 秒后自动降级为拖动模式并 toast 提示。

---

## 构建与运行（需要你本机操作）

1. 安装 **HBuilderX 5.31+**（官方下载：https://www.dcloud.io/hbuilderx.html ）。老版本不能编译支付宝小程序。
2. HBuilderX 打开本目录（`yangguan-uniappx`），确认项目管理器里是 **圆形 U 图标**（uni-app x），`manifest.json` 里有 `"uni-app-x": {}`。若识别错误：项目右键 → 重新识别项目类型。
3. 填写 `manifest.json` → `mp-alipay.appid` 为你在**支付宝开放平台**创建的小程序 AppID；`permission.scope.userLocation.desc` 可按实际审核要求微调。
4. 保证 HBuilderX 底部状态栏的语法平台选择包含「支付宝小程序」，否则专有 API 会告警。
5. 编译产物：`unpackage/dist/dev/mp-alipay`（运行）/ `unpackage/dist/build/mp-alipay`（发行）。
6. 用**支付宝开发者工具**打开产物目录 → 真机预览/调试 → 上传 → 提交审核。
7. 审核与发布费用：支付宝小程序**发布本身不收费**，但需实名/主体/类目资质；定位、支付等能力另按平台规则申请。发布前请核对支付宝开放平台现行规则。
8. CLI/CI 也可用 HBuilderX CLI（https://hx.dcloud.net.cn/cli/README ），本工程未绑定具体 CLI 版本命令，避免误导。

---

## 真机必查清单

- `uni.createCanvasContextAsync` 在支付宝端是否按 `@ready` 正常返回；`ctx.canvas.width/height` 是否可写；`setTransform/drawImage/arc/fill('evenodd')/shadowBlur` 等 API 可用性。
- `uni.getWindowInfo()` / `createSelectorQuery` 得到的 canvas 尺寸是否与屏幕一致（顶部导航条会占用高度，代码里用 `rect.top` 校正触点）。
- `uni.onCompassChange` / `uni.startCompass` 与 `uni.onAccelerometerChange` 的可用性与权限文案；摇晃/倒置时姿态是否合理，必要时改 `lib/orientation.js` 的 `SENSOR_TUNE`。
- `uni.getLocation` 的隐私授权弹窗与 `gcj02` 坐标；定位被拒绝时是否正确回落北京。
- 分享：`uni.canvasToTempFilePath` + `uni.previewImage` 是否支持，`shareCanvas` 隐藏在 `left:-9999px` 时是否仍能绘制。
- 性能：1627 颗星逐帧 `arc` 绘制在中低端安卓机上的帧率；如掉帧，可在 `lib/sky.js` 的 `drawStars` 中提高 `mag` 截断阈值或减少发光层。

---

## 数据与许可

见 `docs/THIRD_PARTY.md`。简言之：`astronomy-engine` MIT，星表/星座等数据源自 d3-celestial（BSD-3-Clause）。若原项目（`github-user112/yangguan`）不是你本人作品，发布前请确认代码/封面图授权。

---

## 官方参考

- uni-app x 介绍（含支付宝小程序支持）：https://doc.dcloud.net.cn/uni-app-x/
- 编译到小程序（支付宝需 HBuilderX 5.31+）：https://doc.dcloud.net.cn/uni-app-x/mp/
- canvas 组件与支付宝端注意事项：https://doc.dcloud.net.cn/uni-app-x/component/canvas.html
- 罗盘 API：https://doc.dcloud.net.cn/uni-app-x/api/compass.html
- 加速度计：https://doc.dcloud.net.cn/uni-app-x/api/accelerometer.html
- 定位：https://doc.dcloud.net.cn/uni-app-x/api/get-location.html
- 支付宝开放平台：https://open.alipay.com
