// Render the still layer separately. Animation keeps using scene coordinates.
export function detail(source, canvas) {
  if (
    !window.Worker ||
    !window.OffscreenCanvas ||
    !window.createImageBitmap ||
    navigator.deviceMemory < 4
  )
    return () => {};
  let active = true;
  const worker = new Worker(new URL("./detail.worker.js", import.meta.url), {
    type: "module",
  });
  const stop = () => {
    active = false;
    worker.terminate();
  };
  worker.onerror = stop;
  worker.onmessage = ({ data: bitmap }) => {
    if (active) {
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      canvas.getContext("2d").drawImage(bitmap, 0, 0);
    }
    bitmap.close();
    stop();
  };
  createImageBitmap(source)
    .then((bitmap) => {
      if (active) worker.postMessage(bitmap, [bitmap]);
      else bitmap.close();
    })
    .catch(stop);
  return stop;
}
