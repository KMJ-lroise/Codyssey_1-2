import { illuminate } from "../components/NightLight";
self.onmessage = ({ data }) => {
  const result = data.map((bitmap) => {
    const canvas = new OffscreenCanvas(1536, 1024);
    illuminate(canvas, bitmap);
    bitmap.close();
    return canvas.transferToImageBitmap();
  });
  self.postMessage(result, result);
};
