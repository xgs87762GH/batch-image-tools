# 批量图片处理

ZTools 插件：批量压缩、格式转换、缩放、水印、合并等图片处理工具。

## 功能

- 图片压缩（质量 / 目标体积）
- 格式转换（JPEG、PNG、WebP、AVIF、TIFF、GIF、BMP、ICO）
- 更改尺寸（像素 / 百分比）
- 旋转 / 翻转
- 固定比例裁剪
- 文字 / 图片水印
- 圆角、边框、边距
- 合并长图 / PDF / 动画 GIF
- 支持拖入文件、文件夹、粘贴图片

## 项目结构

```
batch-image-tools/
├── public/                 # 插件静态资源
│   ├── plugin.json         # ZTools 插件清单
│   ├── logo.png
│   └── preload/            # Node 预加载脚本（sharp 等）
│       ├── lib/            # 工具函数
│       ├── processors/     # 图片处理流水线
│       ├── services.js     # 暴露给前端的 API 入口
│       └── package.json
├── scripts/                # 构建脚本
│   ├── build-preload.mjs   # 构建后安装 preload 依赖
│   ├── clean-build.mjs     # 清理 dist 后重建
│   ├── copy-public.mjs     # 复制 public（排除 node_modules）
│   └── remove-legacy-dirs.mjs
├── src/                    # React 前端
│   ├── App.tsx
│   ├── dev-mock.ts         # 浏览器预览桩
│   └── BatchImage/         # 主功能模块
│       ├── components/     # UI 组件
│       ├── config/         # 工具配置
│       ├── hooks/          # 业务 hooks
│       ├── types.ts
│       └── utils.ts
├── index.html
├── vite.config.js
└── package.json
```

## 开发

```bash
npm run setup
npm run dev
```

在 ZTools 中搜索「批量图片」或「图片处理」打开插件。开发模式会加载 `http://localhost:5173`。

浏览器直接打开 Vite 地址仅可预览 UI；完整图片处理需在 ZTools 中运行。

## 构建

```bash
npm run build
```

产物在 `dist/` 目录，可直接复制到 ZTools 插件目录测试。

若存在历史损坏的 `dist/` 或 `release/` 目录无法删除，可执行：

```bash
npm run clean:legacy
```

## 发布

参考 [ZTools 第一个插件文档](https://ztoolscenter.github.io/ZTools-doc/first-plugin.html)：

```bash
git add .
git commit -m "Initial commit"
ztools publish
```

## 触发指令

- `批量图片` / `图片处理` / `图片压缩`
- 拖入图片文件 / 文件夹
- 粘贴图片
