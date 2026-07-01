/**
 * @file infrastructure.js
 * @description Simulated external LLM/Vector APIs and typed architectural error seams.
 * @author Gemini 3.1 Pro (High) - AI Principal Architect
 */

export class InfrastructureError extends Error {
  constructor(message, statusCode, recoverable) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.recoverable = recoverable;
    this.timestamp = new Date().toISOString();
  }
}

export class TransientError extends InfrastructureError {
  /**
   * Represents recoverable network timeouts, rate limits (429), or temporary upstream concurrency bottlenecks.
   */
  constructor(message, statusCode = 429) {
    super(message, statusCode, true);
  }
}

export class FatalError extends InfrastructureError {
  /**
   * Represents unrecoverable syntax errors (400), authentication failures (401), or schema violations.
   */
  constructor(message, statusCode = 400) {
    super(message, statusCode, false);
  }
}

export class ExternalAIClient {
  /**
   * Simulates calling external LLM inference and Vector Database endpoints.
   * @param {Object} task - Task instance from domain corpus
   * @param {number} attemptNumber - Current execution attempt (1-indexed)
   * @returns {Promise<Object>} Simulated response payload
   */
  static async execute(task, attemptNumber = 1) {
    // Simulate real network latency (50ms - 150ms)
    await new Promise(resolve => setTimeout(resolve, Math.floor(Math.random() * 50) + 20));

    if (task.errorProfile === 'TRANSIENT_429' && attemptNumber < 2) {
      throw new TransientError(
        `[RateLimit 429] Token bucket quota temporarily exhausted for task ${task.id} (${task.name})`,
        429
      );
    }

    if (task.errorProfile === 'TRANSIENT_504' && attemptNumber < 2) {
      throw new TransientError(
        `[GatewayTimeout 504] Vector database indexing shard unresponsive for task ${task.id}`,
        504
      );
    }

    if (task.errorProfile === 'FATAL_400') {
      throw new FatalError(
        `[BadRequest 400] Malformed JSON schema or unresolvable prompt syntax in task ${task.id}`,
        400
      );
    }

    // Success response
    return {
      status: 'OK',
      taskId: task.id,
      model: 'gemini-3.1-pro-high',
      synthesizedOutput: `Successfully processed ${task.type}: ${task.name}. Output tokens generated: ${task.expectedOutputTokens}.`,
      tokensConsumed: task.inputTokens + task.expectedOutputTokens
    };
  }
}
