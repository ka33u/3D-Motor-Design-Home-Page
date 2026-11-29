# 电机研发中心

二维产品展示主页，以电机剖切特写和部件分解图呈现新品管理与电磁设计工作台。通过首页图文、导航、系统搜索或页脚目录直接访问八个系统。

## 系统入口

| 模块 | 示例副页 |
| --- | --- |
| 新品管理 | `/modules/products` |
| 电磁设计工作台 | `/modules/electromagnetic` |
| 绕组工作台 | `/modules/winding` |
| 直驱电机选型工作台 | `/modules/direct-drive` |
| 设计知识库 | `/modules/knowledge` |
| 设计工具箱 | `/modules/toolbox` |
| 电机智造数据与决策平台 | `/modules/decision` |
| 纺织装备工艺交互系统 | `/modules/textile` |

`lib/catalog.ts` 中的 `href` 决定每个系统的跳转目标，可替换为实际业务网址。`features` 和中英文名称参与搜索。内置副页的演示内容见 `app/modules/[id]/page.tsx`。首页与副页共用导航、搜索和分类目录。电磁分解图支持点击标记或使用方向键选择部件。动效遵循系统的减少动态效果偏好。主页图片位于 `public/images/showcase/`。

## 本机运行

需要 Node.js 22.13 或更高版本。

```sh
npm install
npm run dev -- --hostname localhost --port 5173
```

在浏览器打开 http://localhost:5173/ 。

## 检查与构建

```sh
node --test tests/*.test.mjs
npx tsc --noEmit
npm run build
```

## 旧版车间源文件

原 Blender 场景与重建脚本在 `blender/`，建模说明见 [Blender README](blender/README.md)。旧版车间组件、GLB 及对应回归测试仍可用于维护这些模型。
