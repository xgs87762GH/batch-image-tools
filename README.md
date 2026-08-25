# 批量图片处理

ZTools 插件：批量压缩、格式转换、缩放图片。

## 功能

- 批量选择图片或文件夹（支持递归子目录）
- 拖入文件 / 文件夹 / 粘贴图片触发
- 压缩质量调节（10–100）
- 输出格式：原格式、JPEG、PNG、WebP、AVIF
- 按宽度/高度缩放
- 保存方式：同目录另存、覆盖原图、指定输出目录

## 开发

```bash
npm install
cd public/preload && npm install
npm run dev
```

在 ZTools 中输入 `批量图片` 或 `图片处理` 进入插件。开发模式下加载 `http://localhost:5173`。

## 构建

```bash
npm run build
```

产物在 `dist/` 目录，可直接安装到 ZTools 测试。

## 发布

```bash
git init
git add .
git commit -m "Initial commit"
ztools publish
```

参考 [ZTools 第一个插件文档](https://ztoolscenter.github.io/ZTools-doc/first-plugin.html)。
