/**
 * @file utils.js
 * @description Utility helpers for sleep timing, exponential backoff, formatting, and ascii comparison tables.
 * @author Gemini 3.1 Pro (High) - AI Principal Architect
 */

/**
 * Promisified sleep delay in milliseconds.
 * @param {number} ms 
 */
export const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Calculates exponential backoff delay with jitter for resilient retries.
 * @param {number} attempt - Current retry attempt (0-indexed)
 * @param {number} baseMs - Base backoff duration in milliseconds
 * @param {number} maxMs - Maximum cap for backoff duration
 * @returns {number} Delay in milliseconds
 */
export const calculateBackoff = (attempt, baseMs = 50, maxMs = 500) => {
  const exponential = baseMs * Math.pow(2, attempt);
  const jitter = Math.random() * 20;
  return Math.min(exponential + jitter, maxMs);
};

/**
 * Formats a number with commas for readability.
 * @param {number} num 
 */
export const formatNumber = (num) => {
  return new Intl.NumberFormat('en-US').format(num);
};

/**
 * Formats token percentage efficiency.
 * @param {number} naiveTokens 
 * @param {number} resilientTokens 
 */
export const calculateTokenSavings = (naiveTokens, resilientTokens) => {
  if (!naiveTokens) return '0.0%';
  const savings = ((naiveTokens - resilientTokens) / naiveTokens) * 100;
  return `${savings.toFixed(1)}%`;
};
