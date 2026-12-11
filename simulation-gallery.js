const simulationGallery = document.querySelector('.simulation-gallery');
const simulationPhotos = [...simulationGallery.querySelectorAll('.photo-media > img')];
const simulationReducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let simulationPhotoIndex = 0;
let simulationTimer;

function showNextSimulationPhoto() {
  simulationPhotos[simulationPhotoIndex].hidden = true;
  simulationPhotoIndex = (simulationPhotoIndex + 1) % simulationPhotos.length;
  simulationPhotos[simulationPhotoIndex].hidden = false;
}

function updateSimulationTimer() {
  clearInterval(simulationTimer);
  if (!simulationReducedMotion.matches && !document.hidden) {
    simulationTimer = setInterval(showNextSimulationPhoto, 2000);
  }
}

simulationReducedMotion.addEventListener('change', updateSimulationTimer);
document.addEventListener('visibilitychange', updateSimulationTimer);
updateSimulationTimer();
