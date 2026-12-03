# 欧陆词典-Obsidian

Automatically highlight words and phrases from an Eudic vocabulary group or an offline exam reference list in Obsidian Reading view. Matches appear on a light gray background with a short definition underneath. The plugin is free and requires macOS and Obsidian 1.11.4 or newer. Its community directory name is **Eudic Reading Bridge**.

## 使用

在 Obsidian「设置 → 欧陆词典-Obsidian → 词表来源」选择词表，再打开笔记的阅读模式。

- 四级、六级、高考、考研、托福和雅思的离线参考词表来自 ECDICT 衍生数据与中小学课程词汇整理。详见安装包中的词表许可和来源。
- 使用个人欧路生词本时，在 Obsidian 密钥管理器添加[欧路开放 API Token](https://my.eudic.net/OpenAPI/Authorization)，然后在插件设置选择该密钥、拉取分组并选择要标注的生词本。

## 下载

从 [GitHub Releases](https://github.com/Accept7/eudic-reading-bridge/releases/latest) 下载最新 ZIP，将其中的 `eudic-reading-bridge` 文件夹放进 Obsidian 库的 `.obsidian/plugins/`，再在「第三方插件」里启用。

## 数据与版权

同步生词本时，插件向欧路官方 API 请求选定分组的词条和释义。笔记正文在本机匹配，文件内容及个人 Token 不会发送给插件作者。插件还提供手动打开欧路原生 App 和调用其 macOS 系统服务的命令，只有主动运行这些命令时才会把选中文字交给欧路。

© 2026 见刊刊。本项目为独立第三方插件。
