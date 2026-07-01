/**
 * @file coordinator.js
 * @description Orchestrator/Coordinator interacting with Subagents against a duck-typed interface.
 * @author Gemini 3.1 Pro (High) - AI Principal Architect
 */

import { TaskStatus, TaskResult } from './domain.js';
import { sleep } from './utils.js';

export class Coordinator {
  /**
   * @param {string} mode - 'NAIVE' or 'RESILIENT'
   * @param {Object} subagent - Instance implementing async process(task) -> TaskResult
   */
  constructor(mode = 'RESILIENT', subagent) {
    this.mode = mode;
    this.subagent = subagent;
    this.baseCoordinatorContextTokens = 2500; // System instructions, tool definitions, memory state
  }

  /**
   * Executes a list of tasks and returns comprehensive architectural and token usage metrics.
   * @param {Array<Object>} workload - Array of Task instances
   * @returns {Promise<Object>} Aggregated execution report and metrics
   */
  async runWorkload(workload) {
    const startTime = Date.now();
    const results = [];
    let totalCoordinatorInterventions = 0;
    let totalSubagentTokens = 0;
    let totalCoordinatorOverheadTokens = 0;
    let successfulTasks = 0;
    let partialTasks = 0;
    let failedTasks = 0;
    let localRecoveries = 0;

    // Initial coordinator context load for starting the batch
    totalCoordinatorOverheadTokens += this.baseCoordinatorContextTokens;

    for (const rawTask of workload) {
      // Clone task to ensure clean state per scenario run
      const task = Object.assign(Object.create(Object.getPrototypeOf(rawTask)), rawTask);
      task.attempts = 0;

      let taskResult = null;

      if (this.mode === 'NAIVE') {
        // --- NAIVE ANTI-PATTERN ORCHESTRATION ---
        // Because naive subagents let exceptions bubble up, the Coordinator must wrap calls in a cumbersome
        // retry loop. When an exception is trapped here, the Coordinator must re-prompt and re-plan from scratch!
        let coordinatorRetries = 0;
        const maxCoordinatorRetries = 3;

        while (coordinatorRetries <= maxCoordinatorRetries) {
          try {
            taskResult = await this.subagent.process(task);
            totalSubagentTokens += taskResult.tokensConsumed;
            successfulTasks++;
            break;
          } catch (rawException) {
            coordinatorRetries++;
            totalCoordinatorInterventions++;
            // Each coordinator intervention requires re-sending the full 2,500 token system context + task history!
            const retryOverheadTokens = this.baseCoordinatorContextTokens + task.inputTokens + (coordinatorRetries * 300);
            totalCoordinatorOverheadTokens += retryOverheadTokens;

            if (coordinatorRetries <= maxCoordinatorRetries) {
              await sleep(40); // Simulate coordinator re-planning delay
              continue;
            } else {
              // Retries exhausted at coordinator level
              failedTasks++;
              taskResult = new TaskResult({
                taskId: task.id,
                status: TaskStatus.FAILED,
                data: null,
                tokensConsumed: task.inputTokens * (coordinatorRetries + 1),
                coordinatorInterventions: coordinatorRetries,
                attemptLog: [`[Coordinator] ❌ Task ${task.id} failed after ${coordinatorRetries} coordinator re-prompts: ${rawException.message}`],
                errorContext: { message: rawException.message, code: rawException.statusCode || 500 }
              });
              totalSubagentTokens += taskResult.tokensConsumed;
              break;
            }
          }
        }
      } else {
        // --- RESILIENT OPTIMIZED ORCHESTRATION ---
        // The resilient subagent handles transient errors locally and returns structured results for fatal errors.
        // Zero unhandled exceptions bubble up! The Coordinator simply receives structured results.
        taskResult = await this.subagent.process(task);
        totalSubagentTokens += taskResult.tokensConsumed;

        // Check if subagent performed local retries (attemptLog length > 2 indicates retries)
        const retriesCount = taskResult.attemptLog.filter(log => log.includes('Applying exponential backoff') || log.includes('Trapped exception locally')).length;
        if (retriesCount > 0) {
          localRecoveries += retriesCount;
        }

        if (taskResult.status === TaskStatus.SUCCESS) {
          successfulTasks++;
        } else if (taskResult.status === TaskStatus.PARTIAL_SUCCESS) {
          partialTasks++;
          // Structured escalation received: coordinator logs remediation without expensive re-prompt loops!
        } else {
          failedTasks++;
        }
      }

      results.push(taskResult);
    }

    const durationMs = Date.now() - startTime;
    const totalInputTokensConsumed = totalSubagentTokens + totalCoordinatorOverheadTokens;
    const throughput = ((workload.length / Math.max(durationMs, 1)) * 1000).toFixed(2);

    return {
      mode: this.mode,
      totalTasks: workload.length,
      successfulTasks,
      partialTasks,
      failedTasks,
      localRecoveries,
      coordinatorInterventions: totalCoordinatorInterventions,
      totalSubagentTokens,
      totalCoordinatorOverheadTokens,
      totalInputTokensConsumed,
      durationMs,
      throughput,
      results
    };
  }
}
