/**
 * @file subagent-naive.js
 * @description ❌ Anti-pattern implementation: No local error handling, unhandled exception bubbling, over-escalates to Coordinator.
 * @author Gemini 3.1 Pro (High) - AI Principal Architect
 */

import { ExternalAIClient } from './infrastructure.js';
import { TaskResult, TaskStatus } from './domain.js';

export class NaiveSubagent {
  /**
   * @param {string} name - Subagent instance identifier
   */
  constructor(name = 'Naive-Subagent-Worker') {
    this.name = name;
  }

  /**
   * Duck-typed execution contract.
   * In the naive anti-pattern, this method performs ZERO local catch or retry.
   * Any network glitch, rate limit, or timeout immediately crashes out and bubbles up to the Coordinator!
   * 
   * @param {Object} task - Task instance from domain corpus
   * @returns {Promise<TaskResult>}
   * @throws {Error} Raw unhandled infrastructure exception
   */
  async process(task) {
    task.attempts++;
    const attemptLog = [`[${this.name}] Executing task ${task.id} (attempt ${task.attempts})...`];
    
    // NO TRY-CATCH BLOCK HERE! Notice how any exception thrown by execute() bubbles up directly.
    const response = await ExternalAIClient.execute(task, task.attempts);

    attemptLog.push(`[${this.name}] Task ${task.id} completed successfully without local errors.`);

    return new TaskResult({
      taskId: task.id,
      status: TaskStatus.SUCCESS,
      data: response,
      tokensConsumed: response.tokensConsumed,
      coordinatorInterventions: 0,
      attemptLog,
      errorContext: null
    });
  }
}
