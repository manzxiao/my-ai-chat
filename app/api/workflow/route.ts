/**
 * Workflow Demo API — showcases 5 Vercel AI SDK workflow patterns.
 *
 * POST /api/workflow  { pattern: "routing" | "sequential" | "parallel" | "orchestrator" | "evaluator", input: string }
 *
 * Each pattern is a standalone async function using generateText / Output.object.
 * See docs/workflow-research.md for background.
 */
import { generateText, Output } from "ai";
import { z } from "zod";

import { vertex } from "@/app/lib/ai/vertex-models";

const model = vertex("gemini-3-flash-preview");

// ─── Pattern 1: Routing ────────────────────────────────────────────────────────

async function routingWorkflow(input: string) {
  const { output: classification } = await generateText({
    model,
    output: Output.object({
      schema: z.object({
        reasoning: z.string(),
        type: z.enum(["question", "task", "complaint"]),
        complexity: z.enum(["simple", "complex"]),
      }),
    }),
    prompt: `Classify this user message:\n"${input}"\n\nDetermine:\n1. Type (question / task / complaint)\n2. Complexity (simple / complex)\n3. Brief reasoning`,
  });

  const systemPrompts: Record<string, string> = {
    question: "You are a helpful knowledge assistant. Answer concisely.",
    task: "You are a task execution assistant. Outline clear steps.",
    complaint: "You are a customer service expert. Show empathy first, then resolve.",
  };

  const { text: response } = await generateText({
    model,
    system: systemPrompts[classification.type],
    prompt: input,
  });

  return {
    pattern: "routing",
    classification,
    response,
  };
}

// ─── Pattern 2: Sequential Chain ────────────────────────────────────────────────

async function sequentialWorkflow(input: string) {
  // Step 1: Generate initial content
  const { text: draft } = await generateText({
    model,
    prompt: `Write a short product description for: ${input}. Keep it under 100 words.`,
  });

  // Step 2: Quality evaluation
  const { output: quality } = await generateText({
    model,
    output: Output.object({
      schema: z.object({
        score: z.number().min(1).max(10),
        hasCallToAction: z.boolean(),
        issues: z.array(z.string()),
      }),
    }),
    prompt: `Evaluate this product description:\n"${draft}"\n\nRate 1-10, check for call-to-action, list issues.`,
  });

  // Step 3: If quality is low, rewrite
  let finalText = draft;
  if (quality.score < 7 || !quality.hasCallToAction) {
    const { text: improved } = await generateText({
      model,
      prompt: `Improve this product description. Fix these issues: ${quality.issues.join("; ")}. ${!quality.hasCallToAction ? "Add a clear call to action." : ""}\n\nOriginal:\n"${draft}"`,
    });
    finalText = improved;
  }

  return {
    pattern: "sequential",
    steps: {
      draft,
      quality,
      finalText,
      wasRewritten: finalText !== draft,
    },
  };
}

// ─── Pattern 3: Parallelization ─────────────────────────────────────────────────

async function parallelWorkflow(input: string) {
  const [technicalReview, marketReview, legalReview] = await Promise.all([
    generateText({
      model,
      output: Output.object({
        schema: z.object({
          feasibility: z.enum(["feasible", "needs_work", "not_feasible"]),
          concerns: z.array(z.string()),
          estimate: z.string(),
        }),
      }),
      system: "You are a senior engineer evaluating technical feasibility.",
      prompt: `Evaluate the technical feasibility of: ${input}`,
    }),

    generateText({
      model,
      output: Output.object({
        schema: z.object({
          marketFit: z.enum(["strong", "moderate", "weak"]),
          targetAudience: z.string(),
          competitors: z.array(z.string()),
        }),
      }),
      system: "You are a market analyst evaluating product-market fit.",
      prompt: `Evaluate the market potential of: ${input}`,
    }),

    generateText({
      model,
      output: Output.object({
        schema: z.object({
          riskLevel: z.enum(["low", "medium", "high"]),
          concerns: z.array(z.string()),
        }),
      }),
      system: "You are a legal/compliance advisor.",
      prompt: `Evaluate legal and compliance risks of: ${input}`,
    }),
  ]);

  // Aggregate
  const { text: summary } = await generateText({
    model,
    system: "You are a product manager synthesizing multi-team feedback into an executive summary.",
    prompt: `Synthesize these reviews into a concise go/no-go recommendation:\n\nTechnical: ${JSON.stringify(technicalReview.output)}\nMarket: ${JSON.stringify(marketReview.output)}\nLegal: ${JSON.stringify(legalReview.output)}`,
  });

  return {
    pattern: "parallel",
    reviews: {
      technical: technicalReview.output,
      market: marketReview.output,
      legal: legalReview.output,
    },
    summary,
  };
}

// ─── Pattern 4: Orchestrator-Worker ─────────────────────────────────────────────

async function orchestratorWorkflow(input: string) {
  // Orchestrator: plan the work
  const { output: plan } = await generateText({
    model,
    output: Output.object({
      schema: z.object({
        goal: z.string(),
        tasks: z.array(
          z.object({
            id: z.number(),
            description: z.string(),
            type: z.enum(["research", "write", "review"]),
          }),
        ),
      }),
    }),
    system: "You are a project manager. Break the request into 2-4 small, concrete sub-tasks.",
    prompt: `Plan how to accomplish: ${input}`,
  });

  // Workers: execute each task
  const workerPrompts: Record<string, string> = {
    research: "You are a researcher. Provide factual, concise findings.",
    write: "You are a writer. Produce clear, polished content.",
    review: "You are an editor. Review for quality and suggest improvements.",
  };

  const results = await Promise.all(
    plan.tasks.map(async (task) => {
      const { text } = await generateText({
        model,
        system: workerPrompts[task.type],
        prompt: `Task: ${task.description}\n\nContext: The overall goal is "${plan.goal}"`,
      });
      return { ...task, result: text };
    }),
  );

  return {
    pattern: "orchestrator",
    plan,
    taskResults: results,
  };
}

// ─── Pattern 5: Evaluator-Optimizer ─────────────────────────────────────────────

async function evaluatorWorkflow(input: string) {
  const MAX_ITERATIONS = 3;
  let currentOutput = "";
  let iterations = 0;
  const history: { iteration: number; output: string; score: number; feedback: string[] }[] = [];

  // Initial generation
  const { text: initial } = await generateText({
    model,
    prompt: `Write a concise, professional email about: ${input}. Keep it under 150 words.`,
  });
  currentOutput = initial;

  while (iterations < MAX_ITERATIONS) {
    // Evaluate
    const { output: evaluation } = await generateText({
      model,
      output: Output.object({
        schema: z.object({
          score: z.number().min(1).max(10),
          professional: z.boolean(),
          concise: z.boolean(),
          actionable: z.boolean(),
          feedback: z.array(z.string()),
        }),
      }),
      prompt: `Evaluate this email for professionalism, conciseness, and actionability.\n\n"${currentOutput}"`,
    });

    history.push({
      iteration: iterations,
      output: currentOutput,
      score: evaluation.score,
      feedback: evaluation.feedback,
    });

    if (evaluation.score >= 8 && evaluation.professional && evaluation.concise && evaluation.actionable) {
      break;
    }

    // Optimize
    const { text: improved } = await generateText({
      model,
      prompt: `Improve this email based on feedback:\n${evaluation.feedback.join("\n")}\n\nOriginal:\n"${currentOutput}"`,
    });

    currentOutput = improved;
    iterations++;
  }

  return {
    pattern: "evaluator",
    finalOutput: currentOutput,
    totalIterations: iterations,
    history,
  };
}

// ─── Route handler ──────────────────────────────────────────────────────────────

const bodySchema = z.object({
  pattern: z.enum(["routing", "sequential", "parallel", "orchestrator", "evaluator"]),
  input: z.string().min(1).max(2000),
});

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { pattern, input } = parsed.data;
  const start = Date.now();

  const handlers: Record<string, (input: string) => Promise<unknown>> = {
    routing: routingWorkflow,
    sequential: sequentialWorkflow,
    parallel: parallelWorkflow,
    orchestrator: orchestratorWorkflow,
    evaluator: evaluatorWorkflow,
  };

  try {
    const result = await handlers[pattern](input);
    return Response.json({ ok: true, durationMs: Date.now() - start, result });
  } catch (err) {
    console.error(`[workflow-demo] ${pattern} failed:`, err);
    return Response.json({ ok: false, error: String(err) }, { status: 500 });
  }
}
