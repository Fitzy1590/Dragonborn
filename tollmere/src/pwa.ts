/** Registers the offline worker and asks before an update takes over (AC-P4). */
export async function register(canPrompt: () => boolean): Promise<void> {
  const reg = await navigator.serviceWorker.register("./sw.js");
  reg.addEventListener("updatefound", () => {
    const worker = reg.installing;
    worker?.addEventListener("statechange", () => {
      if (worker.state !== "installed" || !navigator.serviceWorker.controller) return;
      const offer = () => {
        if (!canPrompt()) return void setTimeout(offer, 5000);
        const b = document.createElement("button");
        b.className = "prompt go";
        b.textContent = "Update ready: restart";
        b.onclick = () => {
          navigator.serviceWorker.addEventListener("controllerchange", () => location.reload());
          worker.postMessage({ type: "SKIP_WAITING" });
        };
        document.querySelector("#hud")?.append(b);
      };
      offer();
    });
  });
}
