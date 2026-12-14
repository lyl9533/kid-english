# 素材与第三方说明

## 应用与素材

应用源代码及本项目制作的插画、动画代码与示范音频按根目录 MIT 许可证提供。第三方内容保留其独立许可证。当前版本无需密钥。

| 路径 | 来源与用途 |
| --- | --- |
| public/media/art/*.webp | 项目插画与透明角色，动效由 CSS 和 Motion 实现 |
| public/media/voice/v2/*.mp3 | Ming-3.0-tts 合成的 23 段英文示范，文本见同目录清单 |
| public/favicon.svg | 本项目的图形标识 |

示范音频不包含真实儿童录音。浏览器自带朗读和可选的语音识别由设备及浏览器提供，详见隐私说明。

## 字体

英文使用 Fredoka 可变字体，随 @fontsource-variable/fredoka 本地打包，采用 SIL Open Font License 1.1。中文使用设备的系统字体。

## 软件依赖

直接运行与构建依赖采用以下许可证；实际版本以 `package-lock.json` 为准。安装后，各依赖包内含相应许可证及版权声明，分发其代码时需保留。

| 依赖 | 许可证 |
| --- | --- |
| Next.js | MIT |
| React / React DOM | MIT |
| Lucide React | ISC |
| Motion / canvas-confetti | MIT |
| sharp | Apache-2.0 |
| TypeScript | Apache-2.0 |
| @types/node / @types/react / @types/react-dom | MIT |

传递依赖及其许可证见 `package-lock.json` 与各安装包。生成的生产构建可能包含依赖的运行时代码。
