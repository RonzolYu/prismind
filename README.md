# 知谱 Prismind

落雪无声，万物有谱。

[打开知谱](https://ronzolyu.github.io/prismind/) · [学科总谱](https://ronzolyu.github.io/prismind/#home) · [学习路线](https://ronzolyu.github.io/prismind/#routes) · [使用说明](https://ronzolyu.github.io/prismind/LINZHI/KnowledgeGrove/guide.html)

十一谱收录 1,253 节正式课、20 条学习路线和 80 条通用研究方法规划。悬停或轻触四个领域图标，选择对应的谱。按 / 搜索课程或课号。右上角的太阳和月亮切换外观。收藏和阅读进度由浏览器本地保存。

公开版保留课程、习题及配套实验，不提供原始讲义。[语谱](https://ronzolyu.github.io/prismind/#yu) 先选择语言，再浏览本语种的 36 课。共 11 门语言，其中 8 门可在[磨耳朵](https://ronzolyu.github.io/prismind/#listen)中多语混听。古典拉丁语、波斯语、粤语提供文字课程及练习。

## 内容说明

- 韩语部分词典读音核对数据源于韩国国立国语院[《韩国语基础词典》](https://krdict.korean.go.kr/)，经 [basickorean-vocab](https://github.com/basickorean/basickorean-vocab) 整理、按课程词义调整。相关词典数据沿用 [CC BY-SA 2.0 KR](https://creativecommons.org/licenses/by-sa/2.0/kr/)。
- 语谱随课音频使用 [Supertonic 3](https://huggingface.co/Supertone/supertonic-3) 合成，供听辨和跟读练习。仓库不提供模型或声线预设。
- 数学公式使用 KaTeX、STIX Two Math 等本地资源，许可文件随相应资源保留。
- 黑白版使用本地 SVG 图形，保留旧版雪景资源。课程中的外部参考链接指向相应发布机构。

## 站点

静态网页位于 `docs/`。从仓库根目录执行 `python -m http.server 8000 --bind 127.0.0.1 --directory docs`，打开 [本地预览](http://127.0.0.1:8000/) 即可浏览。
