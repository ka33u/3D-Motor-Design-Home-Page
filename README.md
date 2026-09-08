# 机造空间 · 电机研发工作室

Blender 原创建模的工业车间主页。点击设备或底部模块，工程师绕开设备走到目的地，再显示副页入口。

## 已有入口

| 模块 | 示例副页 |
| --- | --- |
| 新品管理 | `/modules/products` |
| 设计知识库 | `/modules/knowledge` |
| 绕组工作台 | `/modules/winding` |
| 性能测试 | `/modules/testing` |
| 质量检测 | `/modules/quality` |
| 工艺装配 | `/modules/assembly` |

副页目前是标明演示内容的入口页，没有接入业务数据库。

## 替换为业务系统网址

编辑 `lib/modules.ts` 对应模块的 `href` 即可。例如：

```ts
href: 'https://your-domain.example/new-products'
```

`title` 为显示名称，`features` 为到达卡片标签。`app/modules/[id]/page.tsx` 是示例副页内容。跳转使用真实的链接，默认当前页面打开；浏览器后退可以回到车间。

## 本机运行

需要 Node.js 22.13 或更高版本。

```sh
npm install
npm run dev -- --host 127.0.0.1 --port 5173
```

浏览器打开 http://localhost:5173/ 。拖拽旋转，滚轮或右侧按钮缩放。点击右侧回转按钮重置视角；Esc 取消当前行走或关闭入口卡片。手机可点击模型、浮动标签或底部横向模块栏。

## 3D 源文件

可编辑的 `Motor_Workshop.blend` 和完整建模脚本在项目同级 `motor-world-assets/` 中。

网页载入 `public/models/workshop.glb` 与 `public/models/engineer.glb`，约 4.5 MB，总计 89 个网格，无外部纹理或 CDN 资源依赖。

Blender 场景使用 Z 向上，网页使用 Y 向上，坐标转换为 `(x, z, -y)`。每个设备网格的 `module` 属性与 `lib/modules.ts` 的 id 对应。人物使用四个独立手臂和腿部枢轴，网页驱动行走动画。

如调整设备位置，同时更新 `lib/modules.ts` 中的 `position`、`arrival`、`label`，以及 `lib/navigation.ts` 内的障碍区域。寻路使用带 0.30m 角色净空的 A*，禁止对角穿越设备角点。

## 检查与构建

```sh
node --test tests/*.test.mjs
npx tsc --noEmit
npm run build
```

验证覆盖所有模块两两通行、中途改道、非法目标、GLB 坐标与尺寸、点击模块元数据及人物枢轴。未进行浏览器自动化交互测试。
