# 精卫填海 · 山海绘卷

[进入 WebGL 有声绘本](https://yangwei251003.github.io/jingwei-sea/) · [看原站、初版与新版的镜头对照](docs/interaction.md)

女娃第一次去看海，手里还攥着一朵花。后来，她变成一只鸟，一趟一趟，把西山的石子衔到东海。海说，再过一万年，你也填不满我。

![精卫面向海上红日展开双翼，三联画封面](docs/cover.webp)

## 读这本书

建议戴耳机，在支持 WebGL 2 的浏览器里全屏打开。试着慢慢横移鼠标，留意远山、花茎和脚边的草如何错开。再快速转向，停住手，看花头和视线分别在什么时候停下来。

| 画面 | 操作 |
| --- | --- |
| 花开 | 在草地上按住，画一条弯曲的花茎，松手看它开花。可以画很多次。 |
| 沉海 | 按住，让最后一朵花浮向水面。 |
| 化羽 | 按住加速，左右转向，上下控制高度。松开后，精卫顺着惯性滑翔。 |
| 衔石 | 依次轻点五次，留意落水声和石头连成的路。 |
| 归岸 | 轻触岸边，让花再次开放。 |

每幕完成操作且旁白结束后出现继续按钮。目录能直接选幕、暂停、开关旁白或摇镜。用耳机可以听见风声随动作变化。

键盘也能阅读。Enter 开始或翻页，空格模拟按下，方向键移动，M 静音，Esc 开关目录。控件获得焦点时，空格和 Enter 操作当前控件。

![在草地上画出五朵各有朝向的花](docs/flowers.webp)
![精卫在石峰之间贴海飞行](docs/flight.webp)

## 本地运行与离线阅读

网页的程序、图片、字体和声音都随仓库提供，无需构建和外部服务。下载并解压后，在项目目录任选一种方式运行。

- **本机预览**　运行 `python -m http.server 8000 --bind 127.0.0.1`，打开[本机地址](http://127.0.0.1:8000/)。
- **单文件离线版**　运行 `python tools/standalone.py jingwei-offline.html`，双击生成的文件。打包程序只使用 Python 3 标准库，包含资源和许可。在部分浏览器中直接双击仓库的 `index.html` 会限制本地图片用作 WebGL 纹理，此时背景采用二维绘制。

画面使用抗锯齿，分辨率随帧耗时调整。没有 WebGL 2 或运行中丢失图形上下文时，绘本切到 Canvas 2D 兼容模式，可继续阅读。

## 制作

- 取材自《山海经·北山经》的精卫神话。女娃等着长高、手里的花和结尾的父女是本次改写。故事从女娃的视角讲述。
- 交互与画风参考 [makemepulse 的 Nomadic Tribe](https://2019.makemepulse.com/) 及其[创作说明](https://www.makemepulse.com/case-study/nomadic-tribe)。本项目独立编写，未引入原站程序、美术和声音。具体实现见[交互笔记](docs/interaction.md)。
- 七张插画使用 OpenAI Image Generation 生成。花田、岸边和海底保留手绘风格的景片。使用 Three.js 实时生成精卫、花卉、鱼群、石柱、古塔等几何体，着色器绘制海面，Canvas 2D 绘制封面画框与远天。
- 女娃的普通话旁白采用本地 Voicebox 和 Qwen3-TTS 0.6B 的 Serena 预设合成，经剪辑、调整停顿和响度后逐句对时。没有克隆真人声线。
- 器乐配乐由 OpenAI Sound 生成并处理循环衔接。风、气泡和石子入水等声音由 Web Audio 实时合成。
- 题字使用 [Ma Shan Zheng](https://github.com/google/fonts/tree/main/ofl/mashanzheng)，正文使用 [Noto Serif SC](https://github.com/google/fonts/tree/main/ofl/notoserifsc)。仓库包含网页使用的字体子集及各自的 SIL OFL 1.1 许可。

## 版本和授权

- **WebGL 版**　加入有惯性的镜头、随笔势弯曲的茎叶、飞行追随相机、石子落水与风声联动，以及离线打包脚本。
- **[Canvas 首版](https://github.com/yangwei251003/jingwei-sea/tree/00319bfc01814764349b6c73d6a6b18716989ebb)**　五幕有声故事、触控与键盘操作、独立的旁白和镜头控制。

仓库包含自编源码、压缩后的运行素材、渲染引擎和实际浏览器截图。单文件离线版可从仓库生成。制作草稿和未选用的录音留在本地。

`vendor/three.r180.min.js` 由 [Three.js r180](https://github.com/mrdoob/three.js/tree/r180) 打包，附[原 MIT 许可](vendor/THREE-LICENSE.txt)。如需重建，在空目录用 npm 安装 `three@0.180.0` 和 `esbuild@0.25.12`，运行以下命令，将产物放回 `vendor/`。

```sh
npx esbuild node_modules/three/build/three.module.js --bundle --format=iife --global-name=THREE --minify --legal-comments=eof --outfile=three.r180.min.js
```

自编程序以 [MIT](LICENSE) 发布。字体遵循 assets 内各自的 OFL 文件。插画与音频不在代码许可范围内。
