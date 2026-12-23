// On-device photo recognition. The photo never leaves the browser.
// Model: MobileNetV2 (ImageNet), run with ONNX Runtime Web.
const Classifier = (() => {
  let ready;
  function load() {
    ready ??= (async () => {
      ort.env.wasm.numThreads = 1;
      ort.env.wasm.wasmPaths = new URL('vendor/', location.href).href;
      const [session, meta] = await Promise.all([
        ort.InferenceSession.create('model/mobilenetv2.onnx', { executionProviders: ['wasm'] }),
        fetch('model/labels.json').then(r => r.json()),
      ]);
      return { session, ...meta };
    })();
    ready.catch(() => { ready = null; });
    return ready;
  }

  function toTensor(img) {
    const n = 224, c = document.createElement('canvas');
    c.width = c.height = n;
    const w = img.naturalWidth, h = img.naturalHeight, s = Math.min(w, h);
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, (w - s) / 2, (h - s) / 2, s, s, 0, 0, n, n);
    const px = g.getImageData(0, 0, n, n).data, out = new Float32Array(3 * n * n);
    const mean = [0.485, 0.456, 0.406], std = [0.229, 0.224, 0.225];
    for (let i = 0; i < n * n; i++)
      for (let k = 0; k < 3; k++) out[k * n * n + i] = (px[i * 4 + k] / 255 - mean[k]) / std[k];
    return new ort.Tensor('float32', out, [1, 3, n, n]);
  }

  // Returns activity scores (0..1), the best activity and the raw labels.
  async function classify(img) {
    const { session, labels, groups } = await load();
    const logits = (await session.run({ [session.inputNames[0]]: toTensor(img) }))[session.outputNames[0]].data;
    const max = Math.max(...logits), exp = Array.from(logits, v => Math.exp(v - max));
    const sum = exp.reduce((a, b) => a + b, 0), p = exp.map(v => v / sum);
    const scores = Object.entries(groups)
      .map(([kind, ids]) => ({ kind, score: ids.reduce((a, i) => a + p[i], 0) }))
      .sort((a, b) => b.score - a.score);
    const top = p.map((v, i) => [v, labels[i]]).sort((a, b) => b[0] - a[0]).slice(0, 3)
      .map(([score, label]) => ({ score, label }));
    return { scores, top, confident: scores[0].score >= 0.3 };
  }
  return { classify };
})();
