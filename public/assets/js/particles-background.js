async function initializeParticlesBackground() {
  const container = document.getElementById("particles-background");
  if (!container || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return;
  }

  if (!window.tsParticles || !window.loadSlim) {
    throw new Error("The self-hosted tsParticles bundles did not load.");
  }

  await window.loadSlim(window.tsParticles);
  await window.tsParticles.load({
    id: container.id,
    options: {
      fullScreen: {
        enable: false
      },
      fpsLimit: 30,
      detectRetina: true,
      particles: {
        color: {
          value: ["#ffffff", "#f04b91"]
        },
        links: {
          enable: true,
          color: "#f04b91",
          distance: 135,
          opacity: 0.16,
          width: 1
        },
        move: {
          enable: true,
          speed: 0.35,
          outModes: {
            default: "out"
          }
        },
        number: {
          value: 38
        },
        opacity: {
          value: 0.28
        },
        shape: {
          type: "circle"
        },
        size: {
          value: {
            min: 1,
            max: 2
          }
        }
      }
    }
  });
}

initializeParticlesBackground().catch((error) => {
  console.error("Unable to initialize the particle background.", error);
});
