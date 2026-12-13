const canvas = document.querySelector("#links");
const map = canvas.parentElement;
const context = canvas.getContext("2d");

function drawLinks() {
  const { width, height } = map.getBoundingClientRect();
  const scale = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  context.setTransform(scale, 0, 0, scale, 0, 0);

  const router = [width * 0.50, height * 0.18];
  const switchNode = [width * 0.50, height * 0.47];
  const client = [width * 0.24, height * 0.75];
  const syslog = [width * 0.76, height * 0.75];
  const branch = height * 0.63;
  const paths = [
    [router, switchNode],
    [switchNode, [switchNode[0], branch], [client[0], branch], client],
    [[switchNode[0], branch], [syslog[0], branch], syslog],
  ];

  context.strokeStyle = "#5bbaff";
  context.lineWidth = 1.5;
  context.shadowColor = "#39a8ff";
  context.shadowBlur = 7;
  for (const [start, ...points] of paths) {
    context.beginPath();
    context.moveTo(...start);
    for (const point of points) context.lineTo(...point);
    context.stroke();
  }

  context.fillStyle = "#a2e4ff";
  context.beginPath();
  context.arc(switchNode[0], branch, 3, 0, Math.PI * 2);
  context.fill();
}

if (context) new ResizeObserver(drawLinks).observe(map);
