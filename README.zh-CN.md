# Search Input

[English](./README.md) | **中文**

一款轻量级的网页输入框**文本扩展与模糊自动补全**扩展，帮助你在任意网页输入框中秒速调用 **AI 提示词（Prompt）、常用文本、开发指令与 CI/CD 流水线名称**。

👉 **[前往 Chrome 应用商店安装](https://chromewebstore.google.com/detail/bimefhhoccabhaafmnplnfnakaccfjjg)**

![Search Input 预览](./doc/store/cws_screenshot_1280x800.png)

---

**还在频繁切窗口复制粘贴 AI 提示词、常用话术、开发指令或冗长难记的 CI/CD 流水线名称吗？**

Search Input 可以把网页上的输入框和富文本编辑器变成高速模糊搜索补全框。无论是在 ChatGPT、Claude、Gemini 对话框，还是在 GitHub、Jenkins、后台表单或客服系统中，只需敲入几个关键字母，就能立刻匹配并上屏常用内容。

**例如：**

- 输入 `sum`，即可立刻模糊匹配到 `Summarize key takeaways in 5 bullet points`、`Status update: On track for Monday` 或 `Security & performance code review`。
- 用 `↑` / `↓` 切换候选，按 `→` 即可一键填入。

**核心亮点：**

- **毫秒级模糊匹配**：无需死记硬背完整前缀，自动按匹配度智能排序。
- **多场景通用**：兼顾 **AI Prompt 快捷调用**、**文本扩展 / 客服常用语** 与 **开发指令 / 流水线名称快速输入**。
- **纯键盘流交互**：`↑` / `↓` 切换候选、`→` 快速上屏，随时按 `Cmd/Ctrl+Shift+I` 打开弹窗新增常用文本。
- **本地存储更安心**：所有常用文本与规则仅保存在本地浏览器（`chrome.storage`），不收集、不上传任何输入内容。

## ✨ 核心功能

### 📚 常用文本分组（Prompt / 常用语 / 指令）

- **按场景分组**：将 AI 提示词、邮件回复话术、代码片段和流水线名称分门别类管理。
- **极速录入**：通过 `Cmd/Ctrl+Shift+I` 打开 Popup 弹窗，随时扩充和切换分组内容。

### 🎯 元素级精准控制

- **右键一键开关**：在任意网页输入框或富文本编辑器上右键，即可针对该元素单独启用或禁用 Search Input。
- **按元素绑定分组**：支持为特定输入框指定生效的常用文本分组，精准隔离、互不干扰。

### ☁️ 数据备份与迁移

- **一键导入导出**：支持将全部配置导出为 JSON 文件备份，轻松迁移到任意新设备。
