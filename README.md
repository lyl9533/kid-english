# 七七趣味英语 · 守护家园大冒险

适合 4–8 岁儿童与家长一起玩。跟米米穿过五座岛，在 32 个单元里开宝箱、听音选图、跟读、找字母和练对话。每个单元有三关，完成首领关会让家园的一片区域恢复颜色。

| 第一次见面 | 守护家园 |
| --- | --- |
| ![欢迎页](docs/screens/welcome.webp) | ![手机家园](docs/screens/phone.webp) |

## 陪孩子开始

1. 点「出发冒险」听故事。家长可以长按两秒并回答算术题，给玩偶拍照、起名、选年龄段。也可跳过，用米米开始第一关。
2. 在宝箱里听示范、看词卡，再参加挑战。跟读默认由家长听完后确认。答错可以重听，跟着亮起的提示再试。
3. 回家园点「出发保护家园」进入推荐关，或从地图选关。每天过一关、收集三个新词、开口三次可领每日宝箱。本周闯关满五天可开周宝箱。
4. 长按家园右上角齿轮两秒并通过验证，调整学习时间、难度、起始岛和语音选项，查看学习报告或导出进度。到达每日时长后，本局结算完会提示休息。家长验证可以再玩一局。

![世界地图](docs/screens/tablet.webp)
![关卡路线](docs/screens/desktop.webp)
![学习词卡](docs/screens/lesson.webp)
![单词图鉴](docs/screens/album.webp)

## 本机运行

使用 Node.js 22.13 或更高版本。以下命令在仓库根目录的 PowerShell 中运行。

```powershell
npm.cmd ci
npm.cmd run dev
```

浏览器打开 http://127.0.0.1:3000 。无需密钥或账号。使用独立浏览器配置做清除和导入测试，避免误删家庭记录。

## 生产构建与验证

```powershell
npm.cmd test
npm.cmd run typecheck
$env:NEXT_PUBLIC_BASE_PATH="/kid-english"
npm.cmd run build
node tests/pages-smoke.mjs
Remove-Item Env:NEXT_PUBLIC_BASE_PATH
npm.cmd run check:release
```

静态文件输出到 `out/`，部署在对应路径下。要在根路径预览，清除上述环境变量后重新运行 `npm.cmd run build` 和 `npm.cmd run preview`。GitHub Actions 对推送和拉取请求执行检查，只有推送至 main 才会部署 GitHub Pages。

## 仓库结构

- `app/` 提供静态入口与全局样式。
- `components/` 包含家园、家长空间、伙伴、战斗与图鉴。
- `lib/curriculum.ts` 存放课程。保留单词 ID，确保旧进度可读。
- `lib/game/` 处理存档、奖励、复习、报告与组题。`lib/audio/` 负责示范、跟读和音效。`lib/storage/` 管理本地照片。
- `public/media/` 提供已处理的 WebP 与示范音频。如有本地原图，可将其放在 `art-src/` 后运行 `npm.cmd run art`。
- `tests/` 包含单元测试和静态导出检查。`scripts/` 包含插画处理与发布审计。

请参阅[架构说明](docs/ARCHITECTURE.md)、[隐私说明](docs/PRIVACY.md)和[素材来源](THIRD_PARTY_NOTICES.md)。照片只保存在当前设备的浏览器内，导出备份不含照片。
