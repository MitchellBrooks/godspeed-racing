const densityTestSection = document.querySelector("#gpx-density-test");

async function showLocalDensityTest() {
  if (!["localhost", "127.0.0.1", "::1", "[::1]"].includes(window.location.hostname)) return;

  const response = await fetch("/__dev/gpx-density/available", { cache: "no-store" });
  if (response.status === 404) return;
  if (!response.ok) {
    throw new Error(`Local GPX test availability check failed with HTTP ${response.status}.`);
  }

  const result = await response.json();
  if (!result.available) return;

  const frame = densityTestSection.querySelector("iframe");
  frame.addEventListener("load", () => {
    const frameDocument = frame.contentDocument;
    if (!frameDocument) {
      console.error("Could not access the local GPX density test frame.");
      return;
    }

    const resizeFrame = () => {
      frame.style.height = `${frameDocument.documentElement.scrollHeight + 2}px`;
    };
    resizeFrame();
    new ResizeObserver(resizeFrame).observe(frameDocument.body);
  });
  frame.src = "/__dev/gpx-density/";
  densityTestSection.hidden = false;
}

showLocalDensityTest().catch((error) => {
  console.error("Could not load the local GPX density test:", error);
});
