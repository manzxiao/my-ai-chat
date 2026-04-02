"use client";

import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Spinner } from "@/components/ui/spinner";

const PATTERNS = [
  {
    id: "routing",
    label: "Routing (路由)",
    desc: "先分类用户意图，再派发给对应的专家角色处理",
    placeholder: "e.g. 我对你们的退款政策非常不满",
    color: "bg-blue-500/10 text-blue-600",
  },
  {
    id: "sequential",
    label: "Sequential (顺序链)",
    desc: "生成 → 评估 → 改写，每一步的输出是下一步的输入",
    placeholder: "e.g. 一款智能水杯，可以追踪饮水量",
    color: "bg-emerald-500/10 text-emerald-600",
  },
  {
    id: "parallel",
    label: "Parallel (并行)",
    desc: "技术 / 市场 / 法务三路并行评审，最后汇总决策",
    placeholder: "e.g. 一个基于 AI 的简历筛选 SaaS 平台",
    color: "bg-violet-500/10 text-violet-600",
  },
  {
    id: "orchestrator",
    label: "Orchestrator-Worker (编排-工人)",
    desc: "调度者拆分任务，多个工人角色并行执行，最后聚合",
    placeholder: "e.g. 写一篇关于 AI Agent 的技术博客",
    color: "bg-amber-500/10 text-amber-600",
  },
  {
    id: "evaluator",
    label: "Evaluator-Optimizer (评估-优化)",
    desc: "生成 → 评分 → 反复改进，直到质量达标或达到最大轮次",
    placeholder: "e.g. 邀请客户参加产品发布会",
    color: "bg-rose-500/10 text-rose-600",
  },
] as const;

type PatternId = (typeof PATTERNS)[number]["id"];

interface WorkflowResult {
  ok: boolean;
  durationMs: number;
  result: Record<string, unknown>;
  error?: string;
}

export default function WorkflowDemoPage() {
  const [selectedPattern, setSelectedPattern] = useState<PatternId>("routing");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<WorkflowResult | null>(null);

  const currentPattern = PATTERNS.find((p) => p.id === selectedPattern)!;

  const run = useCallback(async () => {
    if (!input.trim()) return;
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/workflow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pattern: selectedPattern, input: input.trim() }),
      });
      const data: WorkflowResult = await res.json();
      setResult(data);
    } catch (err) {
      setResult({ ok: false, durationMs: 0, result: {}, error: String(err) });
    } finally {
      setLoading(false);
    }
  }, [input, selectedPattern]);

  return (
    <div className="min-h-screen p-6 md:p-10 max-w-5xl mx-auto space-y-8">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Workflow Patterns Demo</h1>
        <p className="text-muted-foreground mt-1">
          Vercel AI SDK 五种 workflow 模式的实际演示 — 选择模式、输入内容、查看执行结果
        </p>
      </header>

      {/* Pattern selector */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {PATTERNS.map((p) => (
          <button
            key={p.id}
            onClick={() => {
              setSelectedPattern(p.id);
              setResult(null);
            }}
            className={`rounded-xl border p-4 text-left transition-all ${
              selectedPattern === p.id
                ? "border-ring ring-2 ring-ring/30 bg-muted/50"
                : "border-border hover:border-ring/50 hover:bg-muted/30"
            }`}
          >
            <span className={`inline-block rounded-md px-2 py-0.5 text-xs font-medium ${p.color}`}>
              {p.label}
            </span>
            <p className="text-sm text-muted-foreground mt-2 line-clamp-2">{p.desc}</p>
          </button>
        ))}
      </div>

      {/* Input area */}
      <div className="space-y-3">
        <label className="text-sm font-medium">
          输入内容
          <span className="text-muted-foreground font-normal ml-2">({currentPattern.label})</span>
        </label>
        <Textarea
          placeholder={currentPattern.placeholder}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="min-h-24"
        />
        <div className="flex items-center gap-3">
          <Button onClick={run} disabled={loading || !input.trim()}>
            {loading && <Spinner className="mr-1.5" />}
            {loading ? "执行中…" : "运行 Workflow"}
          </Button>
          {result?.ok && (
            <Badge variant="outline" className="tabular-nums">
              {result.durationMs} ms
            </Badge>
          )}
        </div>
      </div>

      {/* Result display */}
      {result && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold">
            {result.ok ? "执行结果" : "执行失败"}
          </h2>

          {result.ok ? (
            <ResultRenderer pattern={selectedPattern} data={result.result} />
          ) : (
            <pre className="whitespace-pre-wrap text-sm text-destructive bg-destructive/5 p-4 rounded-lg border border-destructive/20">
              {result.error ?? JSON.stringify(result, null, 2)}
            </pre>
          )}
        </div>
      )}
    </div>
  );
}

function ResultRenderer({ pattern, data }: { pattern: PatternId; data: Record<string, unknown> }) {
  if (pattern === "routing") return <RoutingResult data={data} />;
  if (pattern === "sequential") return <SequentialResult data={data} />;
  if (pattern === "parallel") return <ParallelResult data={data} />;
  if (pattern === "orchestrator") return <OrchestratorResult data={data} />;
  if (pattern === "evaluator") return <EvaluatorResult data={data} />;
  return <JsonBlock data={data} />;
}

/* ---------- pattern-specific renderers ---------- */

function RoutingResult({ data }: { data: Record<string, unknown> }) {
  const c = data.classification as { type: string; complexity: string; reasoning: string } | undefined;
  return (
    <div className="space-y-4">
      {c && (
        <div className="flex flex-wrap gap-2">
          <Badge variant="secondary">type: {c.type}</Badge>
          <Badge variant="secondary">complexity: {c.complexity}</Badge>
          <p className="text-sm text-muted-foreground w-full">{c.reasoning}</p>
        </div>
      )}
      <Card title="AI 回复">{data.response as string}</Card>
    </div>
  );
}

function SequentialResult({ data }: { data: Record<string, unknown> }) {
  const steps = data.steps as {
    draft: string;
    quality: { score: number; hasCallToAction: boolean; issues: string[] };
    finalText: string;
    wasRewritten: boolean;
  };
  return (
    <div className="space-y-4">
      <Card title="Step 1 — 初稿">{steps.draft}</Card>
      <Card title="Step 2 — 质量评估">
        <div className="flex flex-wrap gap-2 mb-2">
          <Badge variant={steps.quality.score >= 7 ? "secondary" : "destructive"}>
            score: {steps.quality.score}/10
          </Badge>
          <Badge variant={steps.quality.hasCallToAction ? "secondary" : "destructive"}>
            CTA: {steps.quality.hasCallToAction ? "yes" : "no"}
          </Badge>
        </div>
        {steps.quality.issues.length > 0 && (
          <ul className="list-disc list-inside text-sm text-muted-foreground">
            {steps.quality.issues.map((iss, i) => <li key={i}>{iss}</li>)}
          </ul>
        )}
      </Card>
      <Card title={steps.wasRewritten ? "Step 3 — 改写后终稿" : "终稿 (质量达标，无需改写)"}>
        {steps.finalText}
      </Card>
    </div>
  );
}

function ParallelResult({ data }: { data: Record<string, unknown> }) {
  const reviews = data.reviews as Record<string, unknown>;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <Card title="Technical Review">
          <JsonBlock data={reviews.technical as Record<string, unknown>} />
        </Card>
        <Card title="Market Review">
          <JsonBlock data={reviews.market as Record<string, unknown>} />
        </Card>
        <Card title="Legal Review">
          <JsonBlock data={reviews.legal as Record<string, unknown>} />
        </Card>
      </div>
      <Card title="综合建议">{data.summary as string}</Card>
    </div>
  );
}

function OrchestratorResult({ data }: { data: Record<string, unknown> }) {
  const plan = data.plan as { goal: string; tasks: { id: number; description: string; type: string }[] };
  const results = data.taskResults as { id: number; description: string; type: string; result: string }[];
  return (
    <div className="space-y-4">
      <Card title="Plan">
        <p className="font-medium mb-2">{plan.goal}</p>
        <ul className="list-decimal list-inside text-sm text-muted-foreground space-y-1">
          {plan.tasks.map((t) => (
            <li key={t.id}>
              <Badge variant="outline" className="mr-1 text-[10px]">{t.type}</Badge>
              {t.description}
            </li>
          ))}
        </ul>
      </Card>
      {results.map((r) => (
        <Card key={r.id} title={`Worker #${r.id} — ${r.type}`}>
          {r.result}
        </Card>
      ))}
    </div>
  );
}

function EvaluatorResult({ data }: { data: Record<string, unknown> }) {
  const history = data.history as { iteration: number; output: string; score: number; feedback: string[] }[];
  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <Badge variant="secondary">迭代次数: {data.totalIterations as number}</Badge>
        {history.length > 0 && (
          <Badge variant="secondary">
            最终分数: {history[history.length - 1].score}/10
          </Badge>
        )}
      </div>
      {history.map((h) => (
        <Card key={h.iteration} title={`迭代 #${h.iteration}`}>
          <p className="mb-2">{h.output}</p>
          <div className="flex flex-wrap gap-2 mb-1">
            <Badge variant={h.score >= 8 ? "secondary" : "outline"}>score: {h.score}</Badge>
          </div>
          {h.feedback.length > 0 && (
            <ul className="list-disc list-inside text-sm text-muted-foreground">
              {h.feedback.map((f, i) => <li key={i}>{f}</li>)}
            </ul>
          )}
        </Card>
      ))}
      <Card title="最终输出">{data.finalOutput as string}</Card>
    </div>
  );
}

/* ---------- shared helpers ---------- */

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border bg-card p-4">
      <h3 className="text-sm font-semibold mb-2">{title}</h3>
      <div className="text-sm whitespace-pre-wrap">{children}</div>
    </div>
  );
}

function JsonBlock({ data }: { data: Record<string, unknown> }) {
  return (
    <pre className="text-xs bg-muted/50 rounded p-2 overflow-auto max-h-60">
      {JSON.stringify(data, null, 2)}
    </pre>
  );
}
