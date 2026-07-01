/**
 * @file domain.js
 * @description Core domain entities, data models, and simulated test corpus for Subagent Orchestration.
 * @author Gemini 3.1 Pro (High) - AI Principal Architect
 */

export const TaskStatus = Object.freeze({
  PENDING: 'PENDING',
  IN_PROGRESS: 'IN_PROGRESS',
  SUCCESS: 'SUCCESS',
  PARTIAL_SUCCESS: 'PARTIAL_SUCCESS',
  FAILED: 'FAILED',
  ESCALATED: 'ESCALATED'
});

export class Task {
  /**
   * @param {string} id - Unique task identifier
   * @param {string} name - Human readable task name
   * @param {string} type - Workload type (e.g., VECTOR_SEARCH, LLM_SYNTHESIS, CODE_GEN)
   * @param {number} inputTokens - Simulated token length of input context
   * @param {number} expectedOutputTokens - Expected output token length
   * @param {string} errorProfile - Simulated error profile ('NONE', 'TRANSIENT_429', 'TRANSIENT_504', 'FATAL_400')
   */
  constructor(id, name, type, inputTokens, expectedOutputTokens, errorProfile = 'NONE') {
    this.id = id;
    this.name = name;
    this.type = type;
    this.inputTokens = inputTokens;
    this.expectedOutputTokens = expectedOutputTokens;
    this.errorProfile = errorProfile;
    this.status = TaskStatus.PENDING;
    this.attempts = 0;
  }
}

export class TaskResult {
  /**
   * @param {string} taskId - ID of the task executed
   * @param {string} status - Result status from TaskStatus
   * @param {any} data - Successfully retrieved or synthesized data
   * @param {number} tokensConsumed - Total input/output tokens consumed during execution
   * @param {number} coordinatorInterventions - Number of times coordinator had to re-try or intervene
   * @param {Array<string>} attemptLog - Audit trail of retry attempts and local recoveries
   * @param {Object|null} errorContext - Structured error metadata if failed or escalated
   */
  constructor({
    taskId,
    status = TaskStatus.SUCCESS,
    data = null,
    tokensConsumed = 0,
    coordinatorInterventions = 0,
    attemptLog = [],
    errorContext = null
  }) {
    this.taskId = taskId;
    this.status = status;
    this.data = data;
    this.tokensConsumed = tokensConsumed;
    this.coordinatorInterventions = coordinatorInterventions;
    this.attemptLog = attemptLog;
    this.errorContext = errorContext;
    this.timestamp = new Date().toISOString();
  }
}

/**
 * Simulated enterprise workload corpus representing high-concurrency LLM & Vector DB tasks.
 */
export const WorkloadCorpus = [
  new Task('TASK-101', 'Vector Search: Microservices Patterns', 'VECTOR_SEARCH', 1200, 350, 'NONE'),
  new Task('TASK-102', 'LLM Synthesis: Enterprise Security Spec', 'LLM_SYNTHESIS', 2400, 800, 'TRANSIENT_429'),
  new Task('TASK-103', 'Code Generation: Resilient Circuit Breaker', 'CODE_GEN', 3100, 1200, 'TRANSIENT_504'),
  new Task('TASK-104', 'Embeddings Indexing: Q3 Architecture Docs', 'EMBEDDINGS', 1800, 200, 'NONE'),
  new Task('TASK-105', 'Data Extraction: Cloud Financial Billing', 'EXTRACTION', 1500, 450, 'TRANSIENT_429'),
  new Task('TASK-106', 'SQL Generation: Multi-Region Latency Stats', 'SQL_GEN', 900, 300, 'NONE'),
  new Task('TASK-107', 'Multi-Step Reasoner: Distributed Trace Debugging', 'REASONING', 4200, 1500, 'TRANSIENT_504'),
  new Task('TASK-108', 'API Synthesis: OpenAPI 3.1 Gateway Spec', 'API_GEN', 2100, 900, 'TRANSIENT_429'),
  new Task('TASK-109', 'Automated Refactoring: Monolithic Payment Module', 'CODE_GEN', 3800, 1400, 'FATAL_400'),
  new Task('TASK-110', 'Sentiment Analysis: DevX Survey Verbatim', 'ANALYSIS', 850, 150, 'NONE')
];
