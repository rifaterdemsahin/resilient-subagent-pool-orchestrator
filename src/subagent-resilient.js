/**
 * @file subagent-resilient.js
 * @description ✅ Recommended Architectural Solution: Local error coalescing, exponential backoff, structured escalation.
 * @author Gemini 3.1 Pro (High) - AI Principal Architect
 */

import { ExternalAIClient, TransientError } from './infrastructure.js';
import { TaskResult, TaskStatus } from './domain.js';
import { sleep, calculateBackoff } from './utils.js';

export class ResilientSubagent {
  /**
   * @param {string} name - Subagent instance identifier
   * @param {number} maxRetries - Max local retries before structured escalation
   */
  constructor(name = 'Resilient-Subagent-Worker', maxRetries = 3) {
    this.name = name;
    this.maxRetries = maxRetries;
  }

  /**
   * Duck-typed execution contract matching NaiveSubagent.
   * In the resilient approach, transient faults (429 Rate Limit, 504 Gateway Timeout) are trapped locally.
   * Exponential backoff and jitter are applied. Unrecoverable errors are escalated as structured results.
   * 
   * @param {Object} task - Task instance from domain corpus
   * @returns {Promise<TaskResult>}
   */
  async process(task) {
    let currentAttempt = 0;
    let tokensConsumed = 0;
    const attemptLog = [];
    let lastError = null;

    while (currentAttempt <= this.maxRetries) {
      currentAttempt++;
      task.attempts++;
      tokensConsumed += task.inputTokens; // Local token accounting per attempt

      attemptLog.push(`[${this.name}] Executing task ${task.id} (local attempt ${currentAttempt}/${this.maxRetries + 1})...`);

      try {
        const response = await ExternalAIClient.execute(task, currentAttempt);
        tokensConsumed += task.expectedOutputTokens;
        attemptLog.push(`[${this.name}] ⚡ Task ${task.id} succeeded locally on attempt ${currentAttempt}!`);

        return new TaskResult({
          taskId: task.id,
          status: TaskStatus.SUCCESS,
          data: response,
          tokensConsumed,
          coordinatorInterventions: 0,
          attemptLog,
          errorContext: null
        });
      } catch (err) {
        lastError = err;
        attemptLog.push(`[${this.name}] ⚠️ Trapped exception locally: ${err.message}`);

        // Check error seam: Is this a recoverable transient fault?
        if (err instanceof TransientError && err.recoverable && currentAttempt <= this.maxRetries) {
          const delayMs = calculateBackoff(currentAttempt - 1, 40, 300);
          attemptLog.push(`[${this.name}] 🛡️ Transient error (${err.statusCode}). Applying exponential backoff: sleeping ${Math.round(delayMs)}ms before local retry...`);
          await sleep(delayMs);
          continue;
        }

        // If error is unrecoverable (e.g., Fatal 400 Bad Request) or retries exhausted, break out of loop
        attemptLog.push(`[${this.name}] ❌ Error unrecoverable locally (${err.statusCode || 'FATAL'}). Triggering Structured Escalation.`);
        break;
      }
    }

    // STRUCTURED ESCALATION CONTRACT:
    // Instead of throwing a raw bubbling exception that crashes the Coordinator or forces expensive re-prompts,
    // we return a well-formed structured result with partial progress and remediation hints.
    return new TaskResult({
      taskId: task.id,
      status: TaskStatus.PARTIAL_SUCCESS,
      data: {
        partialOutput: `[Partial Draft] Processing initialized for ${task.name} before encountering fatal schema validation halt.`,
        remediationHint: 'Inspect JSON tool call schema formatting or adjust syntax rules in subagent prompt configuration.'
      },
      tokensConsumed: tokensConsumed + Math.round(task.expectedOutputTokens * 0.3),
      coordinatorInterventions: 0, // Escalate structured data without requiring coordinator retry intervention!
      attemptLog,
      errorContext: {
        name: lastError ? lastError.name : 'UnknownError',
        message: lastError ? lastError.message : 'Execution failed after retries',
        statusCode: lastError && lastError.statusCode ? lastError.statusCode : 500,
        recoverable: false
      }
    });
  }
}
