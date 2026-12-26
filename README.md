# 精卫填海 · 山海绘卷

[进入有声绘本](https://yangwei251003.github.io/jingwei-sea/)

女娃第一次去看海，手里还攥着一朵花。后来，她变成一只鸟，一趟一趟，把西山的石子衔到东海。海说，再过一万年，你也填不满我。

![精卫面向海上红日展开双翼，三联画封面](docs/cover.webp)

## 读这本书

下载整个仓库，解压后直接用浏览器打开 `index.html`。网页没有构建步骤、外部服务或对麦克风的需求。也可以在项目目录运行 `python -m http.server 8000 --bind 127.0.0.1`，访问 [本机预览](http://127.0.0.1:8000/)。

| 画面 | 操作 |
| --- | --- |
| 花开 | 在草地上按住，画一条弯曲的花茎，松手看它开花。可以画很多次。 |
| 沉海 | 按住，让最后一朵花浮向水面。 |
| 化羽 | 按住加速，移动手指或鼠标带精卫转向。 |
| 衔石 | 依次轻点五次，留意落水声和石头连成的路。 |
| 归岸 | 轻触岸边，让花再次开放。 |

每幕完成操作且旁白结束后出现继续按钮。目录能直接选幕、暂停、开关旁白或摇镜。用耳机可以听见风声随动作变化。

键盘也能阅读。Enter 开始或翻页，空格模拟按下，方向键移动，M 静音，Esc 开关目录。控件获得焦点时，空格和 Enter 操作当前控件。

![在草地上画出三朵各有朝向的花](docs/flowers.webp)
![振翅穿过云海](docs/flight.webp)

## 制作

- 取材自《山海经·北山经》的精卫神话。女娃等着长高、手里的花和结尾的父女是本次改写。故事从女娃的视角讲述。
- 交互与画风参考 [makemepulse 的 Nomadic Tribe](https://2019.makemepulse.com/) 及其[创作说明](https://www.makemepulse.com/case-study/nomadic-tribe)。本项目独立编写，未引入原站程序、美术和声音。具体实现见[交互笔记](docs/interaction.md)。
- 七张背景插画使用 OpenAI Image Generation 生成。精卫、花卉、水花、云层和光点用 Canvas 2D 实时绘制。
- 女娃的普通话旁白采用本地 Voicebox 和 Qwen3-TTS 0.6B 的 Serena 预设合成，经剪辑、调整停顿和响度后逐句对时。没有克隆真人声线。
- 器乐配乐由 OpenAI Sound 生成并处理循环衔接。风、气泡和石子入水等声音由 Web Audio 实时合成。
- 题字使用 [Ma Shan Zheng](https://github.com/google/fonts/tree/main/ofl/mashanzheng)，正文使用 [Noto Serif SC](https://github.com/google/fonts/tree/main/ofl/notoserifsc)。仓库包含网页使用的字体子集及各自的 SIL OFL 1.1 许可。

## 版本和授权

首版含五幕完整叙事、触控与键盘操作、独立的旁白和镜头控制，以及竖屏海底插画。仓库提供全部运行代码和压缩后的网页素材。制作过程中未选用的录音、原始大图和本机工作文件不在仓库内。

自编程序以 [MIT](LICENSE) 发布。字体遵循 assets 内各自的 OFL 文件。插画与音频不在代码许可范围内。
