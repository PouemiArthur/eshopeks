// Minimal structured logger. Swap for pino/winston in a larger deployment.
const level = process.env.LOG_LEVEL || 'info';

function log(lvl, msg, meta = {}) {
  const entry = { level: lvl, msg, time: new Date().toISOString(), ...meta };
  console.log(JSON.stringify(entry));
}

export default {
  info: (msg, meta) => log('info', msg, meta),
  warn: (msg, meta) => log('warn', msg, meta),
  error: (msg, meta) => log('error', msg, meta),
};
