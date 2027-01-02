# 知谱 Prismind

落雪无声，万物有谱。

[打开知谱](https://ronzolyu.github.io/prismind/) · [学科总谱](https://ronzolyu.github.io/prismind/#home) · [学习路线](https://ronzolyu.github.io/prismind/#routes) · [使用说明](https://ronzolyu.github.io/prismind/LINZHI/KnowledgeGrove/guide.html)

默认打开黑白版。悬停或轻触四个领域图标，选择对应的谱。多册的谱先选分册，然后选大类查看课时。按 / 搜索课程或课号。右上角的太阳和月亮切换外观。收藏和阅读进度由浏览器本地保存。

<!-- catalog-summary -->
19 个子谱、56 册，共 2,497 节正式课、67 条学习路线和 80 篇通用研究方法手册。
<!-- /catalog-summary -->

[美谱 Beautone](https://ronzolyu.github.io/prismind/#beautone) 分八册讲审美、发型、护肤化妆、体态、穿搭、配色与品牌，共 84 课。妆效、肤色和布料保留真实颜色，不随明暗主题反色。艺谱原有的八课已并入其中，旧地址会自动转到新课。

[工坊](https://ronzolyu.github.io/prismind/LINZHI/KnowledgeGrove/工坊.html)集中放置各课的互动功能，可按领域浏览或搜索。[教谱](https://ronzolyu.github.io/prismind/知林建设/P31/index.html#mock)设有模拟面试，按备课、规定问题、试讲、答辩依次计时，也可单练其中一段。码谱、世谱和声谱另有实验页，供改参数观察结果。记录只存在本机。

艺谱设有[练耳房](https://ronzolyu.github.io/prismind/LINZHI/Yilin/site/index.html#ear)，可练音级、音程、调式、节奏、旋律听写、和弦、终止式与和弦进行，也可看谱视唱和打拍，每项分三级。麦克风核对音高只在浏览器内计算，不录音，不上传。音色由程序合成。摄影构图与电影语言共 28 课配有例图，可对照裁切、透视、光线、曝光、景深、白平衡、机位与剪接。多数为按课文数值计算的三维渲染，其余取自本项目的生成静帧。

可直接打开[电谱](https://ronzolyu.github.io/prismind/#amplitune)、[程谱](https://ronzolyu.github.io/prismind/#devscore)、[政谱](https://ronzolyu.github.io/prismind/#polis)、[史谱](https://ronzolyu.github.io/prismind/#chronicle)和[游谱](https://ronzolyu.github.io/prismind/#ludotone)。声谱增收世界语言谱系，思谱、世谱和研谱也可按分册浏览。

在[数谱](https://ronzolyu.github.io/prismind/#shu)课页顶部可跨册对读，试试[条件概率与贝叶斯](https://ronzolyu.github.io/prismind/知林建设/P04/index.html#lesson/2)的人数树。在[研究方法手册](https://ronzolyu.github.io/prismind/知林建设/整合/研谱/index.html#C06)中可以沿同一份调查走完八步，提交选择后查看理由。笔记和实验可按需使用。

在[讲义](https://ronzolyu.github.io/prismind/#books)按子谱、分册和大类阅读网页正文，也可以用课号、题名或关键词搜索。打开任意一篇后，点「讲义目录」回到当前大类，点「课程原站」进入配套练习。网页讲义随公开课程同步更新，原始文档和私人资料不随站发布。

[语谱](https://ronzolyu.github.io/prismind/#yu) 先选择语言，再浏览本语种的 36 课。11 门语言共 396 课，均配有听力练习。在[磨耳朵](https://ronzolyu.github.io/prismind/#listen)中可以单独听一门语言，也可以按单元编排多语播放列表。

## 内容说明

- 韩语部分词典读音核对数据源于韩国国立国语院[《韩国语基础词典》](https://krdict.korean.go.kr/)，经 [basickorean-vocab](https://github.com/basickorean/basickorean-vocab) 整理、按课程词义调整。相关词典数据沿用 [CC BY-SA 2.0 KR](https://creativecommons.org/licenses/by-sa/2.0/kr/)。
- 古典拉丁语、波斯语和粤语的随课录音使用 [eSpeak NG](https://github.com/espeak-ng/espeak-ng) 1.52.0 按发音规则合成，其余八门使用 [Supertonic 3](https://huggingface.co/Supertone/supertonic-3)。合成音的音长、重音或声调可能有偏差，建议结合课文标注练习。仓库不提供模型或声线预设。
- 数学公式使用 KaTeX、STIX Two Math 等本地资源，许可文件随相应资源保留。
- 练耳房的乐谱符号轮廓取自 LilyPond 的 Emmentaler 字体，依 SIL Open Font License 1.1 使用。
- 黑白版使用本地 SVG 图形，保留旧版雪景资源。课程中的外部参考链接指向相应发布机构。
- [世界语言谱系地图](https://ronzolyu.github.io/prismind/知林建设/P15/map/index.html)使用 Glottolog、WALS、Grambank 与 Natural Earth 数据。来源、版本与许可见地图内的资料说明。

## 站点

静态网页位于 `docs/`。从仓库根目录执行 `python -m http.server 8000 --bind 127.0.0.1 --directory docs`，打开 [本地预览](http://127.0.0.1:8000/) 即可浏览。
