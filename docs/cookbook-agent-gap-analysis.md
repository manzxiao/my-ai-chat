## Agent 能力需求对照

| 需求                   | 当前支持          | 说明                                                                             |
| ---------------------- | ----------------- | -------------------------------------------------------------------------------- |
| Multiple LLM           | ✅ 支持           | `vertex()` + `vertexAnthropic()`，可按需切换模型                                 |
| Workflow               | ⚠️                | 需要时间调研                                                                     |
| Stream output          | ✅ 支持           | `streamText` + SSE，已有 Thinking 指示器 + 打字动画                              |
| Planning               | ⚠️ 有限           | 部分不支持 planning mode。可换用 Claude Sonnet 4等                               |
| MCP service/client     | ✅ 支持           | 已集成 `@ai-sdk/mcp`，demo里registry 里有 DeepWiki MCP                           |
| Memory                 | ⚠️ 目前记录在前端 | 当前只有 IndexedDB 存聊天记录，浏览器下会保存                                    |
| Intercept before/after | ⚠️ 存疑           | AI SDK 有 `onFinish`、`onToolCall` 回调，但没有完整的 before/after middleware 链 |

## Tools 需求对照

| Tool                  | 当前状态                      | 可行性                                                  |
| --------------------- | ----------------------------- | ------------------------------------------------------- |
| searchJiraTickets     | ❌ 未实现                     | - 可创建 tool，调用 Cookbook API 或者直接在server上调用 |
| agentConfig           | ✅ 已实现 (带 SessionId 认证) | - 测试用                                                |
| validateCookbookItems | ❌ 未实现                     | 可创建 tool，调用 Cookbook API                          |
| createCookbookList    | ❌ 未实现                     | 可创建 tool，调用 Cookbook API                          |
| leaveComment          | ❌ 未实现                     | 可创建 tool，调用 Cookbook API                          |
| create & assign task  | ❌ 未实现                     | 可创建 tool，调用 Cookbook API                          |

## Feature 需求对照

| Feature                         | 优先级 | 当前状态                                                |
| ------------------------------- | ------ | ------------------------------------------------------- |
| Semantic Mapping for Jargon     | P0     | 调用 Cookbook API 拿到                                  |
| Fix Tool URL Hyperlinks         | P0     | ❌ 未实现 可实现                                        |
| Persistent Chat Logs            | P0     | ✅ 已实现 (IndexedDB)                                   |
| User Feedback (thumbs up/down)  | P1     | ❌ 未实现 调用 Cookbook API                             |
| Comments & Task Assignment Tool | P1     | ❌ 未实现 ？                                            |
| Stop While Generating           | P1     | ✅ 已实现                                               |
| Quick Actions                   | P1     | ✅ 已实现                                               |
| Markdown Formatting             | P2     | ✅ 已实现 (Streamdown + rehype)                         |
| Slack API Tool                  | P1     | ❌ 未实现 有权限可以接入，有demo，但是需要调研          |
| Dynamic prompt loading          | P1     | ❌ 未实现 可实现                                        |
| Undo/Review Capabilities        | P1     | ❌ 未实现 ？                                            |
| Ask for Clarification           | P1     | ⚠️ 有 approval 机制，可扩展 不是hunman in loop?         |
| Viewable/Resumable Chats        | P2     | ✅ 已实现 (多会话切换)                                  |
| Role-Based Prompt Injection     | P2     | ❌ 未实现 动态切换prompt？                              |
| Human-in-the-Loop Generative UI | P2     | ⚠️ 实现 (已有 tool approval，缺 generative UI 编辑确认) |
| Multi-Person Approval Workflow  | P2     | ❌ 未实现 ?                                             |
| Comprehensive Audit Trail       | P2     | ❌ 未实现 可实现                                        |

### 待补齐的关键差距

| 优先级 | 缺口                                               | 补齐方式                                |
| ------ | -------------------------------------------------- | --------------------------------------- |
| P0     | Cookbook 业务 Tools (CRUD items/list/comment/task) | 创建对应 tool，调用 Cookbook API        |
| P1     | Cross-session Memory / RAG                         | 接入向量数据库 需要调研，感觉优先级不高 |
| P1     | 用户反馈 (thumbs up/down)                          | 前端加 MessageAction 组件 + 后端记录    |
| P1     | Dynamic prompt loading                             | 从 agent-config API 加载 system prompt  |
| P1     | Slack API Tool                                     | 创建 Slack tool 优先级低？              |
| P2     | Audit Trail                                        | 请求日志存数据库 ？                     |
| P2     | Role-Based Prompt                                  | 根据用户角色注入不同 system prompt      |
