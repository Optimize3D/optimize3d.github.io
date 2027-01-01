// A sampled, locally recentered web preview. Each 14-byte record retains the
// original station number and range-image address from the registered scan.
(() => {
  const root = document.querySelector('.campus');
  const canvas = root.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const en = document.documentElement.lang === 'en';
  const buttons = [...root.querySelectorAll('button')];
  const marker = root.querySelector('i');
  const caption = root.querySelector('figcaption');
  const label = caption.textContent;
  const countLabel = root.querySelector('output');
  const palette = ['#7de5ff','#ffbd69','#a9aeff','#91efd1','#fd91ad','#e8ed83'];
  const layers = [];
  let yaw = -.44, pitch = .24, zoom = false, stations = false;
  let width, height, drag, frame, detail;

  async function load(level) {
    const response = await fetch(root.dataset.file + level + '.bin');
    if (!response.ok) throw Error(response.status);
    const buffer = await response.arrayBuffer();
    const words = new Uint16Array(buffer);
    const bytes = new Uint8Array(buffer);
    const points = [];
    const rgb = v => Math.min(255, Math.round(v * 1.23 + 12)) >> 3;
    for (let i = 0; i < words.length; i += 7) {
      const x = words[i] / 1000 - 4, y = words[i+1] / 1000 - 4;
      const color = [6,7,8].map(j => rgb(bytes[2*i+j])*8).join(',');
      points.push({
        x, y, z: words[i+2] / 1000 - 4,
        station: bytes[2*i+9], row: words[i+5], column: words[i+6],
        color: 'rgb(' + color + ')', u: 0, v: 0
      });
    }
    layers.push(points);
    countLabel.textContent = layers.flat().length.toLocaleString('en-US') + (en ? ' PTS' : '점');
    render();
  }

  function render() {
    const cos = Math.cos(yaw), sin = Math.sin(yaw);
    const scale = Math.min(width / 7.6, height / 11.3) * (zoom ? 2.32 : 1);
    const radius = (zoom ? 1.45 : 1) * Math.max(1, width/580);
    ctx.clearRect(0,0,width,height);
    for (const layer of layers) {
      for (const point of layer) {
        const {x,y,z,station,color} = point;
        point.u = width/2 + scale*(x*cos - y*sin);
        point.v = height/2 - scale*((z-(zoom ? 7.6 : 4.65))*Math.cos(pitch)
                    - (x*sin + y*cos)*Math.sin(pitch));
        if (point.u < 0 || point.u > width || point.v < 0 || point.v > height) continue;
        ctx.fillStyle = stations ? palette[station-1] : color;
        ctx.fillRect(point.u,point.v,radius,radius);
      }
    }
  }

  function refresh() {
    marker.hidden = true;
    caption.textContent = label;
    if (!frame) frame = requestAnimationFrame(() => { frame = 0; render(); });
  }

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const ratio = Math.min(devicePixelRatio,2);
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx.setTransform(ratio,0,0,ratio,0,0);
    refresh();
  }

  function select(u,v) {
    let nearest, best = 18 ** 2;
    for (const layer of layers) {
      for (const point of layer) {
        const distance = (point.u-u)**2 + (point.v-v)**2;
        if (distance < best) { best = distance; nearest = point; }
      }
    }
    marker.hidden = !nearest;
    if (!nearest) { caption.textContent = label; return; }
    marker.style.left = nearest.u + 'px';
    marker.style.top = nearest.v + 'px';
    const {station,row,column} = nearest;
    caption.textContent = en ? `Station ${station} · Row ${row} · Column ${column}`
                             : `측점 ${station} · 행 ${row} · 열 ${column}`;
  }

  function explore() {
    detail ??= load('detail').catch(() => { detail = null; });
  }

  buttons.forEach((button,i) => button.addEventListener('click', () => {
    if (i < 2) stations = i === 1;
    if (i === 2) zoom = !zoom;
    if (i === 3) { yaw = -.44; pitch = .24; stations = zoom = false; }
    [!stations,stations,zoom].forEach((active,j) => buttons[j].setAttribute('aria-pressed',String(active)));
    if (zoom) explore();
    refresh();
  }));
  canvas.onpointerdown = e => {
    canvas.setPointerCapture(e.pointerId);
    drag = { x:e.clientX, y:e.clientY, yaw, pitch };
  };
  canvas.onpointermove = e => {
    if (!drag) return;
    yaw = drag.yaw + (e.clientX-drag.x)*.009;
    pitch = Math.max(-1.35,Math.min(1.35,drag.pitch+(e.clientY-drag.y)*.008));
    refresh();
  };
  canvas.onpointerup = e => {
    if (drag && Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5) select(e.offsetX,e.offsetY);
    drag = null;
  };
  canvas.onpointercancel = () => { drag = null; };
  canvas.onkeydown = e => {
    if (e.key === 'Enter') return select(width/2,height/2);
    if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)) return;
    e.preventDefault();
    yaw += (e.key==='ArrowRight')*.15 - (e.key==='ArrowLeft')*.15;
    pitch = Math.min(1.35, Math.max(-1.35,pitch + (e.key==='ArrowDown')*.1 - (e.key==='ArrowUp')*.1));
    refresh();
  };

  const observer = new IntersectionObserver(entries => {
    if (!entries[0].isIntersecting) return;
    observer.disconnect();
    load('overview').then(() => {
      root.querySelector('img').hidden = true;
      canvas.hidden = root.querySelector('.campus-tools').hidden = root.querySelector('.campus-hud').hidden = false;
      new ResizeObserver(resize).observe(canvas);
      resize();
    }).catch(() => { /* The scan poster remains available offline. */ });
  }, {rootMargin:'250px'});
  observer.observe(root);
})();
