(function () {
  "use strict";

  const SVG = "http://www.w3.org/2000/svg";
  const MAP_URL = new URL("assets/maps/natural-earth-lac.json", document.currentScript.src);
  const RELIEF_URL = new URL("assets/maps/relieve-lac.webp", document.currentScript.src);
  // Natural Earth I shaded relief, 1:50m v3.2.0. Cropped to 170°W–10°W and 68°N–65°S.
  const RELIEF_BOUNDS = { x: 100, y: 220, width: 1600, height: 1330 };
  const REGION = { x: 575, y: 540, width: 935, height: 945 };
  const WORLD = { left: 330, top: 390, right: 1700, bottom: 1580 };
  const EMPTY = [];
  const markerSpacing = 20;
  let geographyRequest;
  let nextClipId = 0;

  function node(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  }

  function svgNode(tag, attributes = {}) {
    const element = document.createElementNS(SVG, tag);
    for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, String(value));
    return element;
  }

  function geography() {
    geographyRequest ??= fetch(MAP_URL).then(async (response) => {
      if (!response.ok) throw new Error("Cartografía no disponible");
      const { paths } = await response.json();
      if (!Array.isArray(paths) || !paths.length) throw new Error("Cartografía inválida");
      return paths;
    });
    return geographyRequest;
  }

  function bounded({ x, y, width, height }) {
    return {
      x: Math.min(WORLD.right - width, Math.max(WORLD.left, x)),
      y: Math.min(WORLD.bottom - height, Math.max(WORLD.top, y)),
      width, height,
    };
  }

  function centered(x, y, width, height) {
    return bounded({ x: x - width / 2, y: y - height / 2, width, height });
  }

  function fit(view, width, height) {
    const ratio = width / height;
    const fittedWidth = Math.max(view.width, view.height * ratio);
    const fittedHeight = Math.max(view.height, view.width / ratio);
    return {
      x: view.x - (fittedWidth - view.width) / 2,
      y: view.y - (fittedHeight - view.height) / 2,
      width: fittedWidth,
      height: fittedHeight,
    };
  }

  function homeView(focus, origin, points) {
    if (focus === "region" || !points.length) return REGION;
    if (focus === "origin" && origin) return centered(origin.x, origin.y, 205, 205);
    let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
    for (const { x, y } of points) {
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
    const area = focus === "country";
    if (focus === "top") return centered((left + right) / 2, (top + bottom) / 2,
      Math.max(90, (right - left) * 1.5), Math.max(52, (bottom - top) * 1.5));
    return centered((left + right) / 2, (top + bottom) / 2,
      Math.max(area ? 45 : 135, right - left + (area ? 30 : 105)),
      Math.max(area ? 45 : 135, bottom - top + (area ? 30 : 115)));
  }

  function legendItem(kind, text) {
    const item = node("span", "ambientia-map__key");
    const symbol = node("span", "ambientia-map__symbol ambientia-map__symbol--" + kind);
    symbol.setAttribute("aria-hidden", "true");
    item.append(symbol, document.createTextNode(text));
    return item;
  }

  function create(container, { onSelect = () => {}, label = "Mapa de comunidades" } = {}) {
    const map = node("div", "ambientia-map");
    map.setAttribute("role", "group");
    map.setAttribute("aria-label", label);
    const scene = node("div", "ambientia-map__scene");
    const svg = svgNode("svg", { class: "ambientia-map__geo", "aria-hidden": "true" });
    const clipId = "ambientia-relief-" + (++nextClipId);
    const clip = svgNode("clipPath", { id: clipId, clipPathUnits: "userSpaceOnUse" });
    const definitions = svgNode("defs");
    definitions.append(clip);
    const grid = svgNode("path", { class: "ambientia-map__grid" });
    const gridLines = [];
    for (let x = 350; x <= 1650; x += 100) gridLines.push("M" + x + ",350V1590");
    for (let y = 350; y <= 1550; y += 100) gridLines.push("M280," + y + "H1740");
    grid.setAttribute("d", gridLines.join(""));
    const countries = svgNode("g", { class: "ambientia-map__countries", "fill-rule": "evenodd" });
    const relief = svgNode("image", {
      ...RELIEF_BOUNDS, preserveAspectRatio: "none", "clip-path": `url(#${clipId})`,
    });
    const borders = svgNode("g", { class: "ambientia-map__borders" });
    const connection = svgNode("path", { class: "ambientia-map__connection" });
    svg.append(definitions, grid, countries, relief, borders, connection);
    const terrain = node("canvas", "ambientia-map__points");
    terrain.setAttribute("aria-hidden", "true");
    terrain.hidden = true;
    const ink = terrain.getContext("2d");
    const look = getComputedStyle(document.documentElement);
    const colours = Array.from({ length: 5 }, (_, group) => look.getPropertyValue("--cluster-" + group).trim());
    const markers = node("div", "ambientia-map__markers");
    const message = node("p", "ambientia-map__message");
    message.hidden = true;
    message.setAttribute("role", "status");
    const legend = node("div", "ambientia-map__legend");
    legend.hidden = true;
    const matchKey = legendItem("target", "Comunidad comparada");
    const clusterKey = legendItem("cluster", "Comunidades parecidas");
    const topKey = legendItem("top", "Top 10");
    legend.append(legendItem("origin", "Origen"), matchKey, clusterKey, topKey);
    const choices = node("div", "ambientia-map__choices");
    choices.hidden = true;
    choices.setAttribute("role", "group");
    choices.setAttribute("aria-label", "Comunidades cercanas en el mapa");

    const controls = node("div", "ambientia-map__controls");
    const zoomIn = control("+", "Acercar mapa", () => zoom(.7));
    const zoomOut = control("−", "Alejar mapa", () => zoom(1 / .7));
    const reset = control("⌂", "Restablecer vista del mapa", () => move(home));
    controls.append(zoomIn, zoomOut, reset);
    const credit = node("small", "ambientia-map__credit", "Natural Earth");
    scene.append(svg, terrain, markers, message, legend, controls, credit, choices);
    map.append(scene);
    container.replaceChildren(map);

    let records = EMPTY;
    let points = [];
    let byId = new Map();
    let groups = [];
    let originId = "", targetId = "", focus = "region";
    let catalogue = false;
    let clusterMap = false;
    let featuredIds = null;
    let nearbyTop = new Map();
    let home = REGION, view = home, viewport = view;
    let frame = 0, drag = null, pinch = null, dead = false;
    const elements = new Map();

    geography().then((paths) => {
      if (dead) return;
      const shapes = (attributes) => paths.map(d => svgNode("path", { d, ...attributes }));
      countries.append(...shapes());
      clip.append(...shapes({ "clip-rule": "evenodd" }));
      borders.append(...shapes({ "vector-effect": "non-scaling-stroke" }));
      relief.setAttribute("href", RELIEF_URL.href);
    }).catch(() => {
      if (dead) return;
      message.textContent = "Mapa base no disponible. Puedes seguir buscando comunidades por nombre.";
      message.hidden = false;
    });

    function control(text, description, action) {
      const button = node("button", "ambientia-map__control", text);
      button.type = "button";
      button.setAttribute("aria-label", description);
      button.title = description;
      button.addEventListener("click", action);
      return button;
    }

    function scheduleDraw() {
      if (!frame && !dead) frame = requestAnimationFrame(draw);
    }

    function move(next) {
      view = next;
      choices.hidden = true;
      scheduleDraw();
    }

    function zoom(factor, anchor, destination = anchor) {
      const scale = Math.max(factor, .15 / Math.min(view.width, view.height));
      if (scale === 1 && anchor === destination) return false;
      const width = view.width * scale, height = view.height * scale;
      if (width >= REGION.width || height >= REGION.height) {
        if (view === REGION) return false;
        move(REGION);
        return true;
      }
      let x = view.x + view.width / 2, y = view.y + view.height / 2;
      if (anchor) {
        const bounds = scene.getBoundingClientRect();
        if (!bounds.width || !bounds.height) return false;
        const fitted = fit(view, scene.clientWidth, scene.clientHeight);
        const middleX = bounds.left + bounds.width / 2, middleY = bounds.top + bounds.height / 2;
        // Keep the same position on the map under the cursor or the middle of the pinch.
        x += (anchor.x - middleX - (destination.x - middleX) * scale) * fitted.width / bounds.width;
        y += (anchor.y - middleY - (destination.y - middleY) * scale) * fitted.height / bounds.height;
      }
      move(centered(x, y, width, height));
      return true;
    }

    function drawCatalogue(width, height, scale) {
      if (!ink) return;
      const density = Math.min(window.devicePixelRatio || 1, 2);
      const canvasWidth = Math.round(width * density), canvasHeight = Math.round(height * density);
      if (terrain.width !== canvasWidth || terrain.height !== canvasHeight) {
        terrain.width = canvasWidth;
        terrain.height = canvasHeight;
      }
      ink.setTransform(canvasWidth / width, 0, 0, canvasHeight / height, 0, 0);
      ink.clearRect(0, 0, width, height);
      const radius = Math.max(.94, Math.min(3.1, scale * 1.7));
      ink.globalAlpha = scale < 1 ? .94 : 1;
      for (const [index, rows] of groups.entries()) {
        ink.fillStyle = colours[index];
        ink.beginPath();
        for (const point of rows) {
          const x = (point.x - viewport.x) * scale;
          const y = (point.y - viewport.y) * scale;
          if (x < -radius || y < -radius || x > width + radius || y > height + radius) continue;
          ink.moveTo(x + radius, y);
          ink.arc(x, y, radius, 0, Math.PI * 2);
        }
        ink.fill();
      }
    }

    function mapButton(point) {
      const button = node("button", "ambientia-map__marker");
      button.type = "button";
      button.dataset.pointId = point.id;
      const dot = node("span", "ambientia-map__dot");
      const count = node("span", "ambientia-map__top-count");
      const caption = node("span", "ambientia-map__label");
      const name = node("span", "ambientia-map__name");
      const action = node("span", "ambientia-map__compare", "Comparar →");
      caption.append(name, action);
      button.append(dot, count, caption);
      dot.setAttribute("aria-hidden", "true");
      count.setAttribute("aria-hidden", "true");
      caption.setAttribute("aria-hidden", "true");
      button.addEventListener("click", () => selectPoint(point));
      markers.append(button);
      return { button, count, caption, name, action };
    }

    function stackTopMarkers(width, height, scale) {
      const stacks = new Map();
      for (const id of featuredIds ?? EMPTY) {
        const point = byId.get(id);
        if (!point || id === targetId) continue;
        const x = (point.x - viewport.x) * scale;
        const y = (point.y - viewport.y) * scale;
        if (x < 4 || y < 4 || x > width - 4 || y > height - 4) continue;
        const stack = [...stacks.values()].find(([first]) => Math.hypot(point.x - first.x, point.y - first.y) * scale < markerSpacing);
        if (stack) stack.push(point);
        else stacks.set(id, [point]);
      }
      return stacks;
    }

    function draw() {
      frame = 0;
      const width = scene.clientWidth, height = scene.clientHeight;
      if (!width || !height) return;
      viewport = fit(view, width, height);
      const scale = width / viewport.width;
      svg.setAttribute("viewBox", [viewport.x, viewport.y, viewport.width, viewport.height].join(" "));
      if (catalogue) drawCatalogue(width, height, scale);
      nearbyTop = stackTopMarkers(width, height, scale);
      const origin = byId.get(originId);
      const shown = catalogue || clusterMap
        ? [originId, targetId, ...nearbyTop.keys()].map(id => byId.get(id)).filter(Boolean)
        : points;
      const currentIds = new Set(shown.map(point => point.id));
      for (const [id, { button }] of elements) {
        if (currentIds.has(id)) continue;
        if (button === document.activeElement && scene.clientWidth) reset.focus({ preventScroll: true });
        button.remove();
        elements.delete(id);
      }
      for (const point of shown) {
        const item = elements.get(point.id) ?? mapButton(point);
        elements.set(point.id, item);
        const { button, count, caption, name, action } = item;
        const x = (point.x - viewport.x) * scale, y = (point.y - viewport.y) * scale;
        const kind = point.id === originId ? "current" : point.id === targetId ? "target" : "candidate";
        const compareAction = kind === "target" && clusterMap;
        const isFeatured = featuredIds?.has(point.id);
        const stackSize = nearbyTop.get(point.id)?.length ?? 1;
        button.hidden = x < 4 || y < 4 || x > width - 4 || y > height - 4;
        button.dataset.kind = kind;
        button.toggleAttribute("data-highlighted", Boolean(isFeatured));
        button.toggleAttribute("data-near-origin", Boolean(isFeatured && origin
          && Math.hypot(point.x - origin.x, point.y - origin.y) * scale < 13));
        button.dataset.side = x < width * .54 ? "right" : "left";
        button.dataset.vertical = y < 45 ? "down" : "up";
        if (kind === "current" || clusterMap) {
          button.setAttribute("aria-pressed", String(kind !== "candidate"));
        } else button.removeAttribute("aria-pressed");
        button.setAttribute("aria-label", stackSize > 1 ? `${stackSize} comunidades del Top 10 en este punto`
          : (compareAction ? "Comparar con " : kind === "candidate" ? "Seleccionar " : "") +
            point.name + (point.country ? ", " + point.country : "") + (isFeatured ? ", Top 10" : ""));
        count.hidden = stackSize < 2;
        count.textContent = stackSize;
        caption.hidden = kind === "candidate";
        action.hidden = !compareAction;
        name.textContent = point.name;
        button.style.left = x + "px";
        button.style.top = y + "px";
      }
    }

    function set(nextRecords = EMPTY, {
      selectedId = "", destinationId = "", viewType = "region", showCatalogue = false, cluster = null, topIds = null,
    } = {}) {
      const changed = records !== nextRecords;
      const refit = changed || selectedId !== originId || viewType !== focus
        || (viewType === "pair" && destinationId !== targetId);
      if (changed) {
        records = nextRecords;
        points = records.filter(point => point.id && Number.isFinite(point.lat) && Number.isFinite(point.lng))
          .map(point => ({ id: point.id, name: point.name, country: point.country, cluster: point.cluster,
            x: (point.lng + 180) * 10, y: (90 - point.lat) * 10 }));
        byId = new Map(points.map(point => [point.id, point]));
      }
      if (showCatalogue && (changed || !catalogue)) {
        groups = colours.map(() => []);
        for (const point of points) groups[point.cluster]?.push(point);
      } else if (!showCatalogue) groups = [];
      originId = selectedId;
      targetId = destinationId;
      focus = viewType;
      catalogue = showCatalogue;
      clusterMap = cluster !== null;
      featuredIds = topIds;
      terrain.hidden = !catalogue;
      const origin = byId.get(originId), target = byId.get(targetId);
      map.toggleAttribute("data-cluster", clusterMap);
      if (clusterMap) map.style.setProperty("--map-cluster", colours[cluster]);
      else map.style.removeProperty("--map-cluster");
      legend.hidden = clusterMap ? !origin : catalogue || points.length < 2;
      legend.dataset.mode = focus;
      matchKey.hidden = clusterMap;
      clusterKey.hidden = !clusterMap || !catalogue || points.length < 2;
      topKey.hidden = !featuredIds?.size;
      if (focus === "pair" && origin && target) {
        connection.setAttribute("d", "M" + origin.x + "," + origin.y + "L" + target.x + "," + target.y);
      } else connection.removeAttribute("d");
      if (refit) {
        home = homeView(focus, origin, points);
        move(home);
      } else scheduleDraw();
    }

    function pick(event) {
      choices.hidden = true;
      if (!catalogue || !ink || !scene.clientWidth) return;
      const bounds = scene.getBoundingClientRect();
      const scale = viewport.width / scene.clientWidth;
      const x = viewport.x + (event.clientX - bounds.left) * scale;
      const y = viewport.y + (event.clientY - bounds.top) * scale;
      let best = (scale * (event.pointerType === "touch" ? 16 : 9)) ** 2;
      let closest;
      for (const point of points) {
        if (clusterMap && point.id === originId) continue;
        const distance = (point.x - x) ** 2 + (point.y - y) ** 2;
        if (distance >= best) continue;
        best = distance;
        closest = point;
      }
      if (closest) selectPoint(closest);
    }

    function selectPoint(point) {
      choices.hidden = true;
      if (point.id === targetId || focus === "pair") {
        onSelect(point.id);
        return;
      }
      const scale = scene.clientWidth / viewport.width;
      const tolerance = catalogue && !clusterMap ? 2 / scale : 0;
      const colocated = points.filter(candidate => (!clusterMap || candidate.id !== originId)
        && Math.hypot(candidate.x - point.x, candidate.y - point.y) <= tolerance);
      const topStack = point.id === originId && clusterMap
        ? [...nearbyTop.values()].find(([first]) => Math.hypot(point.x - first.x, point.y - first.y) * scale < markerSpacing)
        : nearbyTop.get(point.id);
      const options = [...new Set([...(topStack ?? EMPTY), ...colocated])];
      if (!options.length) return;
      if (options.length === 1) {
        onSelect(options[0].id);
        return;
      }
      const selections = options.map(point => {
        const button = node("button", "ambientia-map__choice", point.name + ", " + point.country);
        button.type = "button";
        button.addEventListener("click", () => {
          choices.hidden = true;
          onSelect(point.id);
        });
        return button;
      });
      choices.replaceChildren(node("strong", "", "Elige una comunidad"), ...selections);
      choices.hidden = false;
      selections[0].focus({ preventScroll: true });
    }

    scene.addEventListener("wheel", (event) => {
      if (!event.cancelable || !event.deltaY || event.target.closest(".ambientia-map__choices")) return;
      const units = [1, 16, scene.clientHeight][event.deltaMode] ?? 1;
      const amount = Math.max(-.45, Math.min(.45, event.deltaY * units * .002));
      if (zoom(Math.exp(amount), { x: event.clientX, y: event.clientY })) event.preventDefault();
    }, { passive: false });

    function clearPan() {
      drag = null;
      scene.classList.remove("ambientia-map__scene--dragging");
    }

    function pinchMap(event) {
      if (event.touches.length !== 2 || !event.cancelable) return;
      const first = event.touches[0], second = event.touches[1];
      if (!scene.contains(first.target) || !scene.contains(second.target)) return;
      event.preventDefault();
      if (drag) clearPan();
      const next = {
        x: (first.clientX + second.clientX) / 2,
        y: (first.clientY + second.clientY) / 2,
        distance: Math.hypot(first.clientX - second.clientX, first.clientY - second.clientY),
      };
      if (pinch?.distance && next.distance) zoom(pinch.distance / next.distance, pinch, next);
      pinch = next;
    }

    function endPinch(event) {
      if (!pinch) return;
      if (event.cancelable) event.preventDefault();
      pinch = Array.from(event.touches).some(touch => scene.contains(touch.target)) ? { distance: 0 } : null;
    }

    scene.addEventListener("touchstart", pinchMap, { passive: false });
    scene.addEventListener("touchmove", pinchMap, { passive: false });
    scene.addEventListener("touchend", endPinch, { passive: false });
    scene.addEventListener("touchcancel", endPinch);

    scene.addEventListener("pointerdown", (event) => {
      if (pinch || !event.isPrimary || event.button !== 0 || event.target.closest("button, .ambientia-map__legend, .ambientia-map__choices")) return;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, view, scale: viewport.width / (scene.clientWidth || 1), moved: false };
    });
    scene.addEventListener("pointermove", (event) => {
      if (!drag || drag.id !== event.pointerId) return;
      const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 7) return;
      if (!drag.moved) {
        if (event.pointerType === "touch" && Math.abs(dy) > Math.abs(dx)) return;
        scene.setPointerCapture(event.pointerId);
        scene.classList.add("ambientia-map__scene--dragging");
        drag.moved = true;
      }
      move(bounded({ ...drag.view, x: drag.view.x - dx * drag.scale, y: drag.view.y - dy * drag.scale }));
    });
    function endPan(event) {
      if (event.pointerId !== drag?.id) return;
      const isTap = !drag.moved && event.type === "pointerup" && scene.contains(event.target);
      clearPan();
      if (isTap) pick(event);
    }
    scene.addEventListener("pointerup", endPan);
    scene.addEventListener("pointercancel", endPan);
    scene.addEventListener("lostpointercapture", endPan);
    scene.addEventListener("keydown", (event) => {
      if (event.key !== "Escape" || choices.hidden) return;
      choices.hidden = true;
      reset.focus({ preventScroll: true });
    });
    const resize = typeof ResizeObserver === "function" ? new ResizeObserver(scheduleDraw) : null;
    if (resize) resize.observe(scene);
    else window.addEventListener("resize", scheduleDraw);
    scheduleDraw();
    return {
      set,
      destroy() {
        dead = true;
        cancelAnimationFrame(frame);
        if (resize) resize.disconnect();
        else window.removeEventListener("resize", scheduleDraw);
        map.remove();
      },
    };
  }

  window.AmbientiaMap = Object.freeze({ create });
})();
