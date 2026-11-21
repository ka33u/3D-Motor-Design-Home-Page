# Blender 场景源文件

- `Motor_Workshop.blend`：可编辑的完整车间，包含八个开放模块和一个封闭预留空间（22×24 车间）。
- `build_workshop.py`：原创建模与导出脚本。
- `workshop-preview.png`：完整车间预览。
- `new-products-detail.png`：新品管理剖切样机近景。
- `decision-platform-detail.png`：电机智造数据与决策平台近景。
- `electromagnetic-detail.png`：电磁设计工作台近景。
- `direct-drive-detail.png`：直驱电机选型工作台近景。
- `textile-detail.png`：纺织装备工艺交互系统近景。

在仓库根目录执行（需要 Blender 4.3 或更高版本，当前场景使用 Blender 5.0 导出）：

```sh
blender --background --factory-startup --python blender/build_workshop.py -- --render --detail --decision-detail --em-detail --direct-drive-detail --textile-detail
```

macOS 安装版可将 `blender` 替换为 `"/Applications/Blender 2.app/Contents/MacOS/Blender"`（按实际安装名称调整）。脚本使用 macOS 的黑体字体；在其他系统运行时，请将脚本中的 `CJK` 字体路径改为本机可用的中文字体。

脚本将更新本目录中的 Blender 文件、预览图和仓库的 `public/models/*.glb`。手动编辑 `.blend` 后请先另存备份，再重新运行脚本。

网站模块地址在 `lib/modules.ts` 中配置。变更设备位置时，还需同步更新模块的标签、到达点及 `lib/navigation.ts` 中的障碍范围。
