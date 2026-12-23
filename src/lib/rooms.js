import reviews from "../shelves.webp";
import projects from "../projects.webp";
import portfolio from "../portfolio.webp";

export const roomImages = [reviews, portfolio, projects];
const images = new Map();
export function preloadRoom(index) {
  if (!images.has(index)) {
    const image = new Image();
    image.decoding = "async";
    image.src = roomImages[index];
    images.set(index, image);
  }
  return images.get(index);
}
