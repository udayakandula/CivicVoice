import { env } from './env.js';

export const logger = {
  info(message, meta = {}) {
    if (env.isTest) return;
    console.log(JSON.stringify({ level: 'info', time: new Date().toISOString(), message, ...meta }));
  },
  warn(message, meta = {}) {
    if (env.isTest) return;
    console.warn(JSON.stringify({ level: 'warn', time: new Date().toISOString(), message, ...meta }));
  },
  error(message, meta = {}) {
    console.error(JSON.stringify({ level: 'error', time: new Date().toISOString(), message, ...meta }));
  },
};
