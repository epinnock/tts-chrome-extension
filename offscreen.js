/* global chrome */

// Minimal spike: verify that Offscreen Document can access WebGPU.
// This does NOT run Kokoro yet; it only proves whether navigator.gpu is usable here.

async function detectWebGPUAsync() {
  try {
    if (!('gpu' in navigator)) {
      return { supported: false, reason: 'navigator.gpu is missing' };
    }

    const adapter = await navigator.gpu.requestAdapter();
    if (!adapter) {
      return { supported: false, reason: 'requestAdapter() returned null' };
    }

    const device = await adapter.requestDevice();
    return {
      supported: true,
      adapterInfo: (await adapter.requestAdapterInfo?.()) ?? null,
      features: Array.from(device.features ?? []),
      limits: device.limits ?? null,
    };
  } catch (err) {
    return { supported: false, reason: err?.message ?? String(err) };
  }
}

// Push a status message once on load (useful for manual inspection).
(async () => {
  const result = await detectWebGPUAsync();
  chrome.runtime.sendMessage({
    action: 'offscreenWebgpuStatus',
    result,
  });
})();

// Allow the service worker to request status deterministically.
chrome.runtime.onMessage.addListener((request, _sender, sendResponse) => {
  if (request?.action !== 'pingWebgpu') return;

  detectWebGPUAsync().then((result) => {
    sendResponse({ ok: true, result });
  });

  return true;
});
