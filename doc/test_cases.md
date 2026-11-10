# Test Case Documentation

This document lists the automated test cases implemented for the Search Input extension.

## 1. Unit Tests (Vitest)

These tests verify the core logic and state management in isolation.

**File**: `src/content/utils/fuzzy-search.test.js`

| ID             | Description               | Expected Result                                             |
| :------------- | :------------------------ | :---------------------------------------------------------- |
| **TC-UNIT-01** | Search with empty term    | Returns all groups/snippets.                                |
| **TC-UNIT-02** | Search with partial match | Returns only snippets containing the term.                  |
| **TC-UNIT-03** | Search with fuzzy match   | Returns snippets matching non-contiguous characters.        |
| **TC-UNIT-04** | Case insensitive search   | Matches regardless of case (e.g., "APPLE" matches "apple"). |
| **TC-UNIT-05** | Search with no match      | Returns an empty array.                                     |
| **TC-UNIT-06** | Highlight with empty term | Returns original text without markup.                       |
| **TC-UNIT-07** | Highlight exact match     | Wraps matching characters in `<strong>` tags.               |
| **TC-UNIT-08** | Highlight fuzzy match     | Wraps individual matching characters in `<strong>` tags.    |

**File**: `src/content/state/store.test.js`

| ID             | Description             | Expected Result                                              |
| :------------- | :---------------------- | :----------------------------------------------------------- |
| **TC-UNIT-09** | Initialize store        | State has default values (`isEnabled: false`, empty arrays). |
| **TC-UNIT-10** | Update single property  | Property value updates correctly.                            |
| **TC-UNIT-11** | Batch update properties | Multiple properties update correctly in one call.            |
| **TC-UNIT-12** | Notify listeners        | Subscribers receive the new state object upon update.        |

**File**: `src/content/utils/dom.test.js`

| ID             | Description          | Expected Result                                                                                   |
| :------------- | :------------------- | :------------------------------------------------------------------------------------------------ |
| **TC-UNIT-13** | DOM - 生成选择器     | `generateSelector` 应为给定元素生成唯一的 CSS 选择器路径。                                        |
| **TC-UNIT-14** | DOM - 获取输入值     | `getInputValue` 应正确获取 `input`、`textarea` 和 `contenteditable` 元素的值。                    |
| **TC-UNIT-15** | DOM - 设置输入值     | `setInputValue` 应正确设置 `input`、`textarea` 和 `contenteditable` 元素的值并触发 `input` 事件。 |
| **TC-UNIT-16** | DOM - 识别可编辑元素 | `isEditableElement` 应正确识别可编辑元素，排除只读或禁用元素。                                    |

## 2. E2E Tests (Playwright)

These tests verify the extension's behavior in a real browser environment (Chromium).

**File**: `tests/e2e/extension.spec.js`

| ID            | Description                             | Steps                                                                                                                 | Expected Result                                             |
| :------------ | :-------------------------------------- | :-------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------- |
| **TC-E2E-01** | 匹配时显示下拉框                        | 1. 加载扩展。<br>2. 预置测试数据。<br>3. 访问页面。<br>4. 聚焦输入框并输入 "how"。                                    | 下拉框出现，包含 "how old are you?"。                       |
| **TC-E2E-02** | 无匹配时隐藏下拉框                      | 1. 加载扩展。<br>2. 预置测试数据。<br>3. 访问页面。<br>4. 聚焦输入框并输入 "xyz"。                                    | 下拉框保持隐藏。                                            |
| **TC-E2E-03** | 键盘导航 - 向下选择                     | 按下 `ArrowDown` 键                                                                                                   | 选中列表中的下一项 (跳过分组标题)。                         |
| **TC-E2E-04** | 键盘导航 - 向上选择                     | 按下 `ArrowUp` 键                                                                                                     | 选中列表中的上一项。                                        |
| **TC-E2E-05** | 键盘导航 - 回车确认                     | 按下 `Enter` 或 `ArrowRight` 键                                                                                       | 将选中项填入输入框并关闭下拉框。                            |
| **TC-E2E-06** | 键盘导航 - ESC 关闭                     | 按下 `Escape` 键                                                                                                      | 关闭下拉框。                                                |
| **TC-E2E-07** | 鼠标交互 - 点击选择                     | 点击下拉列表项                                                                                                        | 将其填入输入框并关闭下拉框。                                |
| **TC-E2E-08** | 上下文菜单 - 禁用元素                   | 在输入框右键选择“Disable Search Input”                                                                                | 阻止该元素显示下拉框。                                      |
| **TC-E2E-09** | 网站启用                                | 当网站在设置中启用时                                                                                                  | 输入框应显示下拉框。                                        |
| **TC-E2E-10** | 网站禁用                                | 当网站在设置中禁用时                                                                                                  | 输入框不应显示下拉框。                                      |
| **TC-E2E-11** | 组合状态 - 网站启用 & 默认状态          | 网站启用时                                                                                                            | 右键菜单应显示“Disable Search Input”，输入框应显示下拉框。  |
| **TC-E2E-12** | 组合状态 - 网站启用 & 元素禁用          | 网站启用但特定元素禁用时                                                                                              | 右键菜单应显示“Enable Search Input”，输入框不应显示下拉框。 |
| **TC-E2E-13** | 组合状态 - 网站禁用 & 元素启用          | 网站禁用但特定元素启用时                                                                                              | 右键菜单应显示“Disable Search Input”，输入框应显示下拉框。  |
| **TC-E2E-14** | 组合状态 - 网站禁用 & 默认状态          | 网站禁用且无特定规则时                                                                                                | 右键菜单应显示“Enable Search Input”，输入框不应显示下拉框。 |
| **TC-E2E-15** | 组合状态 - 网站启用 & 元素禁用 (持久化) | 1. 设置元素禁用规则。<br>2. 确保网站启用。<br>3. 刷新页面。                                                           | 右键菜单应显示“Enable Search Input”，输入框不应显示下拉框。 |
| **TC-E2E-16** | 富文本编辑器宿主归一化                  | 1. 在 contenteditable 容器内的子元素上设置规则。<br>2. 确保网站默认禁用或显式禁用。<br>3. 聚焦 contenteditable 元素。 | 下拉框应出现，表明规则已归一化到宿主元素。                  |
| **TC-E2E-17** | 上下文菜单文案同步                      | 1. 禁用插件。<br>2. 立即再次右键（不重新聚焦）。                                                                      | 右键菜单应立即显示“Enable Search Input”，无需第二次右键。   |

## 待实现 (Pending)

请在此处添加新的测试用例，格式如下：

- `[类型]` **描述**：预期结果

示例：

- `[Unit]` **测试空搜索**：输入空字符串时，应返回所有结果。
- `[E2E]` **测试设置按钮**：点击设置图标，应跳转到设置页面。

(请直接在下方添加您的用例)

```

```
