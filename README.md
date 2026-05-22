# QR 图片菜单

这是一个 Firefox 扩展，会在图片右键菜单里增加两个操作：

- 扫描QR并复制
- 扫描QR并打开网站

## 本地开发

1. 安装依赖：

```bash
npm install
```

2. 做一次语法和清单检查：

```bash
npm run check
npm run lint
```

`npm run lint` 会先把 `background.js` 打包到 `dist/background.js`，再做扩展清单检查。

## 在 Firefox 里运行

我在当前环境里没有检测到 Firefox 可执行文件，所以不能直接替你启动浏览器测试。你可以这样手动加载：

1. 打开 Firefox。
2. 访问 `about:debugging#/runtime/this-firefox`。
3. 点击“临时加载附加组件”。
4. 选择这个项目里的 `manifest.json`。
5. 随便打开一张带 QR 码的图片，右键就能看到两个新菜单。

如果你装了 `web-ext` 和本机 Firefox，也可以在项目根目录执行：

```bash
npx web-ext run
```

## 说明

- 识别逻辑使用 `jsQR`。
- 如果二维码内容是 `http` 或 `https` 链接，“扫描QR并打开网站”会直接新开标签页。
- 如果二维码内容不是网站地址，打开操作会提示失败，但复制操作仍然会把内容放入剪贴板。
