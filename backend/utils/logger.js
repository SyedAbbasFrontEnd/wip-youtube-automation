const fs = require('fs');
const path = require('path');

class Logger {
  constructor() {
    this.logs = [];
    this.maxLogs = 100;
    this.logFile = path.join(__dirname, '../logs/app.log');
    this.ensureLogDirectory();
  }

  ensureLogDirectory() {
    const logDir = path.dirname(this.logFile);
    if (!fs.existsSync(logDir)) {
      fs.mkdirSync(logDir, { recursive: true });
    }
  }

  log(message, type = 'info') {
    const logEntry = {
      timestamp: new Date().toISOString(),
      type,
      message
    };

    this.logs.unshift(logEntry);
    if (this.logs.length > this.maxLogs) {
      this.logs = this.logs.slice(0, this.maxLogs);
    }

    const colors = {
      info: '\x1b[36m',
      success: '\x1b[32m',
      warning: '\x1b[33m',
      error: '\x1b[31m'
    };
    const reset = '\x1b[0m';
    
    console.log(
      `${colors[type] || colors.info}[${type.toUpperCase()}]${reset} ${message}`
    );

    const logLine = `[${logEntry.timestamp}] [${type.toUpperCase()}] ${message}\n`;
    fs.appendFileSync(this.logFile, logLine);

    return logEntry;
  }

  info(message) {
    return this.log(message, 'info');
  }

  success(message) {
    return this.log(message, 'success');
  }

  warning(message) {
    return this.log(message, 'warning');
  }

  error(message) {
    return this.log(message, 'error');
  }

  getLogs(limit = 50) {
    return this.logs.slice(0, limit);
  }

  clearLogs() {
    this.logs = [];
  }
}

module.exports = new Logger();