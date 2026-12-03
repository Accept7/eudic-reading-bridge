# 欧陆词典-Obsidian

Select text in Obsidian to look it up in the native Eudic dictionary app on macOS. Definitions use the dictionaries already enabled in Eudic. The plugin can also translate and read selections aloud using the system services registered by Eudic. Saving a selected English word to an Eudic vocabulary group is optional and uses your own Eudic API token.

The plugin is free. It requires Obsidian 1.11.4 or newer and the macOS Eudic app. Search for **Eudic Reading Bridge** in the Community directory, or unzip the GitHub release and place the plugin folder in your vault's `.obsidian/plugins/` folder.

在 Obsidian 笔记里选中文字，直接用 macOS 上的欧路词典查词。释义显示在欧路自己的窗口中，沿用你启用的词库。插件由见刊刊维护，是独立开发的第三方插件。

## 安装与使用

需要 Obsidian 1.11.4 或更新版本，以及 macOS 版欧路词典。社区目录名为 **Eudic Reading Bridge**。也可从 GitHub Releases 下载 ZIP，把其中的 `eudic-reading-bridge` 文件夹放入当前库的 `.obsidian/plugins/` 后启用。手动安装版显示为 **欧陆词典-Obsidian**。

- **查词**：在笔记里选择单词或短语，点击「欧路查词」。编辑区右键菜单和命令面板也能查词，左侧书本按钮可以手动输入。
- **翻译和朗读**：点击「欧路翻译」，或从命令面板运行查词、翻译或朗读。可给这些命令设置快捷键。首次使用如提示服务不可用，请打开欧路词典后再试。
- **收藏到生词本**：可选。给插件配置你的[欧路开放 API Token](https://my.eudic.net/OpenAPI/Doc_Index)，拉取分组并选择收藏位置。之后可在选中文字时点击「收藏到欧路」。

## 费用、账号和数据

当前全部插件功能免费。词典 App 和欧路账号由用户自行取得。查词、翻译和朗读无需在插件内配置账号或 Token。生词本功能需要欧路账号和个人 Token。

只有在用户主动点击或运行命令时，插件才把选中文字交给本机欧路 App。查词使用欧路公开的 [URL Scheme](https://docs.eudic.net/1/jin-jie-gong-neng/url-scheme)。翻译和朗读使用 macOS 自带的 `osascript` 调用欧路的系统服务，文本通过独立的临时粘贴板传递，系统剪贴板内容不受影响。

The plugin runs two macOS executables after explicit user actions. It uses `/usr/bin/open` to target the Eudic dictionary app by its bundle identifier and `/usr/bin/osascript` to invoke its registered Services. Selected text is passed as an argument to a fixed command.

拉取分组或收藏时，插件直接向欧路官方的 `https://api.frdic.com` 发请求，传输所需的 Token，以及收藏时选择的单词和分组。Token 由 Obsidian 的密钥管理器保存。插件没有自建服务器或使用统计，不附带欧路软件或词库。

## Build

Run `npm ci`, `npm run check`, and `npm run build` from the repository root. The three installation files are written to `dist/`. Building requires Node.js. Using the plugin requires macOS.

## 版权与许可

© 2026 见刊刊。插件代码以 [MIT 许可证](LICENSE) 发布，复制或再分发时须保留版权声明和许可文本。欧路词典和 Obsidian 及其各自的商标、软件和词库归相应权利人所有。
