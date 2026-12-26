// Fill the gap between the last two painted capitals in the sky plate.
export function arcade(c, night) {
  c.save();
  const stone = c.createLinearGradient(0, 318, 0, 389);
  stone.addColorStop(0, night ? "#273152" : "#716585");
  stone.addColorStop(1, night ? "#647fc0" : "#d8bbbe");
  const brass = night ? "#c58953" : "#fbc072";
  const stations = [779, 812, 845, 876, 904];
  const level = (x) => 319 + 5 * Math.sin(((x - 779) * Math.PI) / 125);
  for (let i = 0; i < 4; i++) {
    const a = stations[i],
      b = stations[i + 1],
      y = level(a),
      z = level(b);
    c.beginPath();
    c.moveTo(a, y);
    c.lineTo(b, z);
    c.lineTo(b, z + 19);
    c.bezierCurveTo(b - 5, z + 1, a + 6, y + 1, a, y + 19);
    c.closePath();
    c.fillStyle = stone;
    c.fill();
    c.strokeStyle = night ? "#563932" : "#574358";
    c.lineWidth = 1.2;
    c.stroke();
    for (const dy of [0, 3]) {
      c.strokeStyle = brass;
      c.lineWidth = 0.85;
      c.beginPath();
      c.moveTo(a, y + dy);
      c.lineTo(b, z + dy);
      c.stroke();
    }
  }
  for (const x of stations.slice(1, -1)) {
    const y = level(x);
    const g = c.createLinearGradient(x - 5, 0, x + 5, 0);
    (night
      ? ["#151c40", "#52689a", "#273b61", "#192147", "#b89779"]
      : ["#5b4a65", "#e6c8aa", "#b0969f", "#746280", "#fee1b8"]
    ).forEach((color, i) => g.addColorStop(i / 4, color));
    c.fillStyle = g;
    c.fillRect(x - 4, y + 11, 8, 388 - y - 11);
    for (const [base, w, h] of [
      [y + 9, 14, 3],
      [y + 12, 11, 3],
      [y + 15, 10, 2],
      [382, 11, 4],
      [386, 14, 3],
      [y - 3, 10, 4],
    ]) {
      c.fillStyle = "#5a3840";
      c.fillRect(x - w / 2, base, w, h);
      c.fillStyle = brass;
      c.fillRect(x - w / 2, base, w, 1);
    }
    c.fillStyle = "#543035";
    c.fillRect(x - 1.3, y - 15, 2.6, 12);
    c.beginPath();
    c.moveTo(x, y - 18);
    c.lineTo(x + 4, y - 12);
    c.lineTo(x, y - 6);
    c.lineTo(x - 4, y - 12);
    c.fill();
    c.fillStyle = "#fff4cf";
    c.beginPath();
    c.arc(x, y - 12, 2.15, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}
