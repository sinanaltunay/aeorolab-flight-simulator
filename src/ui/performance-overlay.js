// Local diagnostics for the main flight renderer. Called only after successful visible draws.
export function createPerformanceOverlay(renderer, meter, getQuality) {
  const panel = document.createElement('pre');
  panel.hidden = true;
  panel.id = 'flight-diagnostics';
  panel.setAttribute('aria-label', 'Uçuş performansı');
  panel.style.cssText = 'position:fixed;top:8px;right:8px;z-index:1900;margin:0;padding:8px 10px;border-radius:6px;background:#081321ed;color:#fff;font:12px/1.45 ui-monospace,monospace;pointer-events:none';
  document.body.append(panel);

  let previous = null, sampleStart = null, frames = 0, totalFrames = 0, elapsed = 0;
  document.addEventListener('visibilitychange', () => {
    previous = sampleStart = null;
    frames = 0;
  });
  return (now) => {
    if (previous === null) {
      previous = sampleStart = now;
      return;
    }
    const interval = now - previous;
    previous = now;
    elapsed += interval;
    frames++;
    totalFrames++;
    const sampleMs = now - sampleStart;
    if (sampleMs < 1000) return;

    const quality = getQuality();
    const canvas = renderer.domElement;
    const { calls, triangles } = renderer.info.render;
    const { gpu, tex } = meter.snapshot();
    const lines = [
      `FPS ${(1000 * frames / sampleMs).toFixed(1)} · Ort. ${(1000 * totalFrames / elapsed).toFixed(1)}`,
      `Son kare aralığı ${interval.toFixed(1)} ms`,
      `Çizim çağrısı ${calls} · Üçgen ${triangles}`,
      `${quality.label} · ${canvas.width}×${canvas.height} · DPR ${renderer.getPixelRatio().toFixed(2)}`,
      `Gölge ${renderer.shadowMap.enabled ? 'açık' : 'kapalı'} · Arazi hata çarpanı ${quality.terrainError}`,
      `WebGL tahmini ${gpu} MiB · Dokular ${tex} MiB`,
    ];
    const heap = performance.memory?.usedJSHeapSize;
    if (Number.isFinite(heap)) lines.push(`JS yığını ${Math.round(heap / 1048576)} MiB`);
    panel.hidden = false;
    panel.textContent = lines.join('\n');
    sampleStart = now;
    frames = 0;
  };
}
