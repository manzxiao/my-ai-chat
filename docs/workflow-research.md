# Workflow 调研：Vercel AI SDK 工作流场景与实现方式

> 对应 `cookbook-agent-gap-analysis.md` 第 6 行：**Workflow ⚠️ 需要时间调研**

## 一、什么是 AI Workflow

AI Workflow 是指 **多个 LLM 调用按特定模式串/并联**，区别于：

- **单轮对话**：一问一答，`streamText` 默认 `stepCountIs(1)`
- **Agent 循环**：同一个 `streamText` 内用 `stepCountIs(N)` 自动多步调工具
- **Workflow**：**你自己用代码编排多个 `generateText` / `streamText` 的组合**，控制流程、路由、聚合

## 二、Vercel AI SDK 官方 Workflow 模式（5 种）

来源：[AI SDK Agents > Workflows](https://github.com/vercel/ai/blob/main/content/docs/03-agents/03-workflows.mdx)

### 1. Sequential Chain（顺序链）

**场景**：前一步输出是后一步输入。如：生成文案 → 质量评分 → 不合格则重写。

```
用户输入 → [Step 1: 生成] → [Step 2: 评估] → 不合格? → [Step 3: 改写] → 最终输出
```

**适合你们的场景**：
- 生成 Cookbook item 描述 → 校验是否符合规范 → 不符合自动修正
- 用户提问 → 先搜 Jira → 根据结果生成回答

**实现**：多个 `generateText` 串联，每步用 `Output.object` 拿结构化输出做条件判断。

---

### 2. Routing（路由分发）

**场景**：先分类用户意图，再走不同处理逻辑。

```
用户输入 → [分类器: general / refund / technical]
              ├── general   → 通用客服模型 (小模型, 省钱)
              ├── refund    → 退款专用 prompt + 收集信息
              └── technical → 技术支持 prompt + 排查步骤
```

**适合你们的场景**：
- 用户消息分类（查 item / 建 list / 问问题 / 创建 Jira ticket）→ 走不同 tool 组合
- 简单问题用 Flash 模型，复杂问题自动切 Claude

**实现**：第一步 `generateText` + `Output.object` 做分类，第二步按 `type` 字段选模型/prompt。

---

### 3. Parallelization（并行）

**场景**：多个独立子任务同时跑，最后汇总。

```
代码提交 → Promise.all([
              安全审查,
              性能审查,
              代码质量审查
           ]) → [汇总模型: 生成综合报告]
```

**适合你们的场景**：
- 同时查 BigQuery 数据 + 查 Jira tickets + 查 Cookbook items → 汇总回答
- 多维度校验 item（名称、价格、分类同时检查）

**实现**：`Promise.all([generateText(...), generateText(...), ...])` 并行执行，拿到结果后再调一次汇总。

---

### 4. Orchestrator-Worker（编排器 + 工人）

**场景**：一个"主脑"做规划，多个"工人"做执行。

```
需求描述 → [编排器: 拆解为子任务列表]
              ├── Worker 1: 创建文件 A
              ├── Worker 2: 修改文件 B
              └── Worker 3: 删除文件 C
           → 汇总结果
```

**适合你们的场景**：
- 用户说"帮我创建一个新 list，包含这 5 个 item，然后分配给 John"
  → 编排器拆出：createList → addItems × 5 → assignTask
  → 每个 worker 独立调 Cookbook API

**实现**：编排器用 `Output.object` 输出 `{ tasks: [...] }`，再 `Promise.all` 执行每个 task 的 worker。

---

### 5. Evaluator-Optimizer（评估-优化循环）

**场景**：生成 → 评分 → 不达标就改 → 再评 → 直到满意或达到最大轮次。

```
while (iterations < MAX && quality < threshold) {
  translation = generateText("翻译...")
  quality = generateText("评估翻译质量...")
  if (quality < threshold) {
    translation = generateText("根据反馈改进...")
  }
  iterations++
}
```

**适合你们的场景**：
- 生成 item 描述 → 检查是否有必填字段缺失 → 补全 → 再检查
- SQL 生成 → 执行验证 → 报错就修正 → 重新执行

---

## 三、与当前项目对接方式

当前 `app/api/chat/route.ts` 用的是 **单次 `streamText` + `stepCountIs(5)` + tools**，属于 **Agent 循环模式**。

### Agent 循环 vs Workflow 对比

| 维度 | Agent 循环 (当前) | Workflow |
|------|-------------------|----------|
| 编排方式 | SDK 自动循环 | **你自己写代码** 控制流程 |
| 灵活性 | 模型决定下一步 | **开发者决定** 下一步 |
| 可预测性 | 低（模型可能跑偏） | **高**（代码控制分支） |
| 适用场景 | 开放式对话 + 工具 | **有固定流程的业务** |
| 错误处理 | 靠 `prepareStep` | 每步都可以 try/catch |
| 成本控制 | 依赖 `stopWhen` | 每步可以选不同大小的模型 |

### 推荐：两者结合

```
用户消息
  │
  ├── 简单对话 → 现有 streamText agent 循环 (不变)
  │
  └── 复杂业务流程 → Workflow 编排
        例如 "创建 list 并分配任务":
        1. [路由] 识别意图 → "create_and_assign"
        2. [顺序] createList → addItems → assignTask
        3. [评估] 检查每步是否成功 → 失败则重试
        4. 返回最终结果给 streamText 回复用户
```

## 四、Human-in-the-Loop 与 Workflow 的关系

当前项目已有 **tool approval** 机制（`needsApproval: true`），这属于 Workflow 中的「人工闸门」：

| 模式 | 实现方式 | 你们的状态 |
|------|---------|-----------|
| Tool Approval (单人) | `needsApproval` + `addToolApprovalResponse` | ✅ 已有 |
| Multi-Person Approval | 需要后端存审批状态 + 轮询/WebSocket 通知 | ❌ 未实现 |
| Generative UI 确认 | 模型生成 UI → 用户编辑 → 确认后继续 | ⚠️ 缺编辑确认 |

## 五、结论与建议

| 建议 | 说明 | 优先级 |
|------|------|--------|
| **不需要额外框架** | Vercel AI SDK 本身的 `generateText` + `Output.object` + `Promise.all` 就够编排 | — |
| 路由模式 | 按用户意图分流到不同处理链，简单问题用小模型 | P1 |
| 顺序链 | 针对 Cookbook CRUD 等有明确步骤的业务 | P1 |
| 并行 | 多数据源同时查询再汇总 | P2 |
| 评估-优化循环 | SQL 生成校验、内容质量检查 | P2 |
| 编排器-工人 | 复杂多步创建/批量操作 | P2 |

### gap-analysis 建议更新

```
| Workflow | ✅ 可实现 | AI SDK 原生支持 5 种 workflow 模式（顺序/路由/并行/编排/评估），
|          |           | 用 generateText + Output.object 编排，不需要额外框架 |
```
