const teamSlides = [
  "assets/img/web/splash_image.jpg",
  "assets/img/web/team_splash_image.jpg",
  "assets/img/web/team_splash_image_2.jpg",
  "assets/img/web/team_splash_image_3.jpg",
  "assets/img/web/team_splash_image_4.jpg",
  "assets/img/web/team_splash_image_5.jpg",
  "assets/img/web/team_splash_image_6.jpg",
  "assets/img/web/team_splash_image_7.jpg"
];
const slideLayers = document.querySelectorAll(".team-slide");
const slideshowToggle = document.querySelector(".slideshow-toggle");
const [previousSlideButton, , nextSlideButton] = document.querySelectorAll(".slideshow-control");
let activeLayer = 0;
let requestedSlide = 0;
let slideRequest = 0;
let slideshowTimer;
let preloadedImage;
let isPaused = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function preloadNextSlide(index) {
  const nextSlide = (index + 1) % teamSlides.length;
  const nextImageUrl = new URL(teamSlides[nextSlide], document.baseURI).href;
  if (preloadedImage && preloadedImage.src === nextImageUrl) {
    return;
  }

  preloadedImage = new Image();
  preloadedImage.decoding = "async";
  preloadedImage.src = nextImageUrl;
}

function showAdjacentSlide(direction) {
  const nextSlide = (requestedSlide + direction + teamSlides.length) % teamSlides.length;
  const nextLayer = 1 - activeLayer;
  const incomingImage = slideLayers[nextLayer];
  const outgoingImage = slideLayers[activeLayer];
  const request = ++slideRequest;
  requestedSlide = nextSlide;

  incomingImage.onload = () => {
    if (request !== slideRequest) {
      return;
    }
    incomingImage.alt = "Godspeed Racing team image";
    incomingImage.classList.add("is-active");
    incomingImage.setAttribute("aria-hidden", "false");
    outgoingImage.classList.remove("is-active");
    outgoingImage.setAttribute("aria-hidden", "true");
    activeLayer = nextLayer;
    requestedSlide = nextSlide;
    preloadNextSlide(nextSlide);
  };
  incomingImage.onerror = () => {
    if (request === slideRequest) {
      console.error(`Unable to load team slideshow image: ${teamSlides[nextSlide]}`);
      requestedSlide = (nextSlide - direction + teamSlides.length) % teamSlides.length;
    }
  };
  incomingImage.src = teamSlides[nextSlide];
}

preloadNextSlide(requestedSlide);

function updateSlideshowTimer() {
  window.clearInterval(slideshowTimer);
  slideshowToggle.classList.toggle("is-paused", isPaused);
  slideshowToggle.setAttribute("aria-label", `${isPaused ? "Play" : "Pause"} slideshow`);
  if (!isPaused) {
    slideshowTimer = window.setInterval(() => showAdjacentSlide(1), 5000);
  }
}

previousSlideButton.addEventListener("click", () => {
  showAdjacentSlide(-1);
  updateSlideshowTimer();
});
nextSlideButton.addEventListener("click", () => {
  showAdjacentSlide(1);
  updateSlideshowTimer();
});
slideshowToggle.addEventListener("click", () => {
  isPaused = !isPaused;
  updateSlideshowTimer();
});

updateSlideshowTimer();
