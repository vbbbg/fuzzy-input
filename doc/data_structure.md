# 数据结构文档

## 概述

本文档记录了 Fuzzy Input 扩展在 `chrome.storage.local` 中使用的数据结构。

## 当前 Schema

### 1. 片段分组 (`snippetGroups`)

存储用户定义的分组及其关联的片段。

**类型:** `Array<Group>`

**Group 对象结构:**

```json
{
  "id": "string (UUID)",
  "name": "string",
  "snippets": ["string", "string"]
}
```

**示例:**

````json
[
  {
    "id": "default",
    "name": "默认",
    "snippets": ["你好", "世界"]
  },
  {
    "id": "123e4567-e89b-12d3-a456-426614174000",
    "name": "工作",
    "snippets": ["会议", "邮件签名"]
  }
]

### 2. 站点配置 (`[hostname]`)

存储特定网站的配置。键是主机名（例如 `google.com`）。

**类型:** `Object`

#### 格式

```json
{
  "enabled": "boolean",
  "activeGroups": ["string (UUID)"]
}
````
