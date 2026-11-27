# 第三方代码与数据许可

本工程由 `github-user112/yangguan`（小米浏览器 Vibe Coding 大赛参赛作品「仰观 · 实时星图」）移植而来。发布前请确认你有权使用原项目的代码、封面与文字。

## astronomy-engine

- 来源：https://github.com/cosinekitty/astronomy ，项目中使用的文件对应 2.1.19 浏览器构建 `astronomy.browser.min.js`。
- 许可：MIT（原文保留在 `lib/astronomy.js` 文件头部的注释块中）。
- 用途：恒星时、赤道坐标→地平坐标、日月行星位置、月相。

## d3-celestial 数据

- 来源：https://github.com/ofrohn/d3-celestial （作者 Olaf Frohn）。
- 许可：BSD-3-Clause。
- 用途：恒星表（`stars.6.json`）、星座与连线（`constellations*.json`）、梅西耶天体（`messier.json`）经原项目 `tools/build-data.mjs` 裁剪后生成 `lib/skydata.js`。
- 二十八宿 / 三垣为原项目自建示意数据（宿度为示意，分界由距星赤经推算）。

## uni-app x / DCloud

- 框架与内置组件/API 由 DCloud 提供，使用其官方工具链编译；遵循 DCloud 相关许可协议。

## 原项目中的其它说明

- 原项目声明「不收集任何用户信息、不发起网络请求；定位只在本机内存中用于星图解算，刷新即清空」。本移植保持零后端、零网络请求（除小程序平台自身的定位授权与分享预览）。
- 原项目「非小米官方发布」的声明在移植后不再适用；支付宝小程序请以你自己的主体与类目提交审核。
