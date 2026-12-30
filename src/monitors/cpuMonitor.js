// Measures CPU used by this Node process (all its threads). 100% = one full core.
function startCpuMonitor({ limit, intervalMs, samples, onOverload }) {
  let lastUsage = process.cpuUsage();
  let lastTime = process.hrtime.bigint();
  let highCount = 0;

  const timer = setInterval(() => {
    const usage = process.cpuUsage(lastUsage); // microseconds since the last reading
    const now = process.hrtime.bigint();
    const elapsedMicros = Number(now - lastTime) / 1000;
    const percent = ((usage.user + usage.system) / elapsedMicros) * 100;
    lastUsage = process.cpuUsage();
    lastTime = now;

    highCount = percent >= limit ? highCount + 1 : 0;
    if (highCount) console.warn(`CPU ${percent.toFixed(1)}% (${highCount}/${samples})`);
    if (highCount >= samples) {
      clearInterval(timer);
      onOverload(percent);
    }
  }, intervalMs);

  return () => clearInterval(timer);
}

module.exports = { startCpuMonitor };
