# 守护家园大冒险 · 0.2.0 架构

## 静态入口与界面

Next.js App Router 在构建期导出 HTML、样式、脚本和静态资源。浏览器从页面内的欢迎画面启动，GameProvider 恢复本机进度后，Screens 选择新手引导或家园。页面栈在内存中维护，刷新回到入口。进入战斗时再加载 BattleStage。构建时设置 NEXT_PUBLIC_BASE_PATH，图片和音频经 lib/assets.ts 拼接路径。

| 模块 | 职责 |
| --- | --- |
| components/GameApp.tsx | 页面栈、转场、退出确认、语音授权与当日时长判断 |
| components/Adventure.tsx | 家园状态、区域复色、地图热点、关卡路线、每日与周奖励 |
| components/Family.tsx | 新手故事、家长验证、设置、报告与备份 |
| components/PhotoCropper.tsx | 读取方向、裁剪和输出透明圆形贴纸 |
| components/battle/ | 学习卡、四种技能、提示重试、结算 |
| components/Album.tsx | 图鉴、掌握标记、休息及再玩验证 |

## 课程和战斗

lib/curriculum.ts 提供五岛 32 单元。单词键保持 `${unitId}.${slug}`，关卡键由单元 ID、冒号和关卡序号组成。rules.ts 负责解锁、推荐、星级和经验。session.ts 按档位和关卡生成题目，加入到期复习词。答错时先重听，再提示正确选项并重新排队。孩子可以继续尝试。

学习过的词卡和开口次数在互动中记录。结算时发送 finishBattle，reducer 汇总星级、经验、金币和有效秒数。有效时长按页面可见且未打开退出对话框的时间累计，退出未结算的一局不会增加每日时长。report.ts 用本周有记录的首次作答计算正确率。旧存档缺少 questions 与 hits 时不计入该项。单词复习按 srs.ts 的盒级调度，达到第三级视为掌握。

## 存储和音频

- save.ts 验证版本、字段、日期、范围和课程键，store.tsx 以 300 毫秒防抖写入 localStorage，pagehide 时立即刷新待写内容。清除会取消待写任务并跳过重置产生的那次写入。
- lib/storage/photo.ts 只在 IndexedDB 中保存本机伙伴贴纸，组件通过临时对象 URL 共享它。导入覆盖学习进度，保留本机照片并关闭语音识别。
- speech.ts 优先使用学习词卡匹配的内置音频，再尝试浏览器朗读。播放失败时显示字幕。listen.ts 只在授权后尝试语音识别，识别不可用时由家长确认。sfx.ts 用 Web Audio 合成游戏音效。

## 发布验证

Node 测试覆盖词库、语音匹配、复习、出题、进度、统计、奖励和存档。Pages 冒烟测试检查导出首页、资源前缀、全部插画、声音清单、体积预算和 API 目录。仓库工作流只发布通过检查的 out 目录。

本轮本机 Chrome 检查覆盖手机 360×740、平板 1024×768 与桌面 1440×900。截图在 screens 目录。Lighthouse 13.8.0 移动端欢迎页单次实测为性能 99、无障碍 100。分数会受设备和网络影响。人工复核时请另外检查真实手机拍照、浏览器语音、横竖屏切换和设备存储限制。
