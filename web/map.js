(function () {
  "use strict";

  const SVG = "http://www.w3.org/2000/svg";
  const MAP_URL = new URL("assets/maps/natural-earth-lac.json", document.currentScript.src);
  const REGION = Object.freeze({ x: 575, y: 565, width: 935, height: 920 });
  const WORLD = Object.freeze({ left: 330, top: 390, right: 1700, bottom: 1580 });
  let geographyRequest;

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
    if (!geographyRequest) {
      geographyRequest = fetch(MAP_URL).then((response) => {
        if (!response.ok) throw new Error("Cartografía no disponible");
        return response.json();
      }).then((data) => {
        if (!Array.isArray(data.paths) || !data.paths.length) {
          throw new Error("Cartografía inválida");
        }
        return data.paths;
      });
    }
    return geographyRequest;
  }

  function place(point) {
    return { x: (point.lng + 180) * 10, y: (90 - point.lat) * 10 };
  }

  function bounded(view) {
    return {
      ...view,
      x: Math.min(WORLD.right - view.width, Math.max(WORLD.left, view.x)),
      y: Math.min(WORLD.bottom - view.height, Math.max(WORLD.top, view.y)),
    };
  }

  function fit(view, width, height) {
    if (!width || !height) return view;
    const ratio = width / height;
    const projectedWidth = Math.max(view.width, view.height * ratio);
    const projectedHeight = Math.max(view.height, view.width / ratio);
    return {
      x: view.x - (projectedWidth - view.width) / 2,
      y: view.y - (projectedHeight - view.height) / 2,
      width: projectedWidth,
      height: projectedHeight,
    };
  }

  function homeView(focus, origin, target, points) {
    if (!origin || focus === "region") return REGION;
    const a = place(origin);
    if (focus === "origin" || !target) {
      return bounded({ x: a.x - 195, y: a.y - 195, width: 390, height: 390 });
    }
    const coordinates = (focus === "results" ? points : [origin, target]).map(place);
    const xs = coordinates.map(({ x }) => x);
    const ys = coordinates.map(({ y }) => y);
    const left = Math.min(...xs);
    const right = Math.max(...xs);
    const top = Math.min(...ys);
    const bottom = Math.max(...ys);
    const width = Math.max(235, right - left + 105);
    const height = Math.max(210, bottom - top + 125);
    return bounded({
      x: (left + right - width) / 2,
      y: (top + bottom - height) / 2,
      width,
      height,
    });
  }

  function legendItem(className, text) {
    const item = node("span", "ambientia-map__key");
    const symbol = node("span", className);
    symbol.setAttribute("aria-hidden", "true");
    item.append(symbol, document.createTextNode(text));
    return item;
  }

  function create(container, { onSelect = () => {}, label = "Mapa de comunidades" } = {}) {
    if (!(container instanceof HTMLElement)) throw new TypeError("Hace falta un contenedor para el mapa");
    const map = node("div", "ambientia-map");
    map.setAttribute("role", "group");
    map.setAttribute("aria-label", label);
    const scene = node("div", "ambientia-map__scene");
    const svg = svgNode("svg", { class: "ambientia-map__geo", "aria-hidden": "true" });
    const grid = svgNode("path", { class: "ambientia-map__grid" });
    const gridLines = [];
    for (let x = 350; x <= 1650; x += 100) gridLines.push(`M${x},350V1590`);
    for (let y = 350; y <= 1550; y += 100) gridLines.push(`M280,${y}H1740`);
    grid.setAttribute("d", gridLines.join(""));
    const countries = svgNode("g", { class: "ambientia-map__countries", "fill-rule": "evenodd" });
    const connection = svgNode("path", { class: "ambientia-map__connection" });
    svg.append(grid, countries, connection);

    const markers = node("div", "ambientia-map__markers");
    const message = node("p", "ambientia-map__message");
    message.hidden = true;
    message.setAttribute("role", "status");
    const legend = node("div", "ambientia-map__legend");
    legend.hidden = true;
    legend.append(legendItem("ambientia-map__symbol ambientia-map__symbol--origin", "Origen"),
      legendItem("ambientia-map__symbol ambientia-map__symbol--target", "Coincidencia"));

    const controls = node("div", "ambientia-map__controls");
    const zoomIn = control("+", "Acercar mapa", () => zoom(0.72));
    const zoomOut = control("−", "Alejar mapa", () => zoom(1 / 0.72));
    const reset = control("⌂", "Restablecer vista del mapa", () => {
      view = { ...home };
      draw();
    });
    controls.append(zoomIn, zoomOut, reset);
    const credit = node("small", "ambientia-map__credit", "Natural Earth");
    scene.append(svg, markers, message, legend, controls, credit);
    map.append(scene);
    container.replaceChildren(map);

    let elements = [];
    let previous = "";
    let home = REGION;
    let view = { ...home };
    let viewport = view;
    let dragging = null;
    let dead = false;

    geography().then((paths) => {
      if (dead) return;
      const shapeNodes = paths.map((d) => svgNode("path", { d, "vector-effect": "non-scaling-stroke" }));
      countries.append(...shapeNodes);
    }).catch(() => {
      if (dead) return;
      message.textContent = "Mapa base no disponible. Puedes elegir una comunidad con el selector.";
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

    function zoom(factor) {
      const width = view.width * factor;
      const height = view.height * factor;
      if (width < 72 || height < 70) return;
      if (width >= REGION.width || height >= REGION.height) {
        view = { ...REGION };
      } else {
        view = bounded({
          x: view.x + (view.width - width) / 2,
          y: view.y + (view.height - height) / 2,
          width,
          height,
        });
      }
      draw();
    }

    function draw() {
      const width = scene.clientWidth;
      const height = scene.clientHeight;
      if (!width || !height) return;
      viewport = fit(view, width, height);
      svg.setAttribute("viewBox", [viewport.x, viewport.y, viewport.width, viewport.height].join(" "));
      for (const [button, point] of elements) {
        const pos = place(point);
        const x = width * (pos.x - viewport.x) / viewport.width;
        const y = height * (pos.y - viewport.y) / viewport.height;
        button.hidden = x < 11 || y < 11 || x > width - 11 || y > height - 11;
        button.style.left = `${x}px`;
        button.style.top = `${y}px`;
        button.dataset.side = x < width * 0.55 ? "right" : "left";
      }
    }

    function set(points = [], { selectedId, targetId, focus = "region" } = {}) {
      const active = selectedId == null ? "" : String(selectedId);
      const destination = targetId == null ? "" : String(targetId);
      const localPoints = new Map();
      for (const point of points) {
        if (!point || point.id == null || point.lat == null || point.lng == null) continue;
        const latitude = Number(point.lat);
        const longitude = Number(point.lng);
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude)
            || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) continue;
        const id = String(point.id);
        localPoints.set(id, {
          id,
          label: String(point.name || id),
          country: String(point.country || ""),
          lat: latitude,
          lng: longitude,
          kind: id === destination ? "target" : id === active ? "current" : point.kind || "origin",
        });
      }
      const state = JSON.stringify([active, destination, focus, [...localPoints.values()]]);
      if (state === previous) { draw(); return; }
      previous = state;

      const origin = localPoints.get(active);
      const target = localPoints.get(destination);
      home = homeView(focus, origin, target, [...localPoints.values()]);
      view = { ...home };
      connection.removeAttribute("d");
      legend.hidden = !origin || !target;
      if (origin && target) {
        const a = place(origin);
        const b = place(target);
        connection.setAttribute("d", `M${a.x},${a.y}L${b.x},${b.y}`);
      }
      const ordered = [...localPoints.values()].sort((a, b) =>
        Number(a.kind === "current" || a.kind === "target")
        - Number(b.kind === "current" || b.kind === "target"));
      const focusedId = markers.contains(document.activeElement)
        ? document.activeElement.dataset.pointId
        : null;
      elements = ordered.map((point) => {
        const button = node("button", "ambientia-map__marker");
        button.type = "button";
        button.dataset.kind = point.kind;
        button.dataset.pointId = point.id;
        button.setAttribute("aria-label", point.country ? `${point.label}, ${point.country}` : point.label);
        if (point.kind === "current" || point.kind === "target") button.setAttribute("aria-pressed", "true");
        const dot = node("span", "ambientia-map__dot");
        const name = node("span", "ambientia-map__label", point.label);
        dot.setAttribute("aria-hidden", "true");
        name.setAttribute("aria-hidden", "true");
        button.append(dot, name);
        button.addEventListener("click", () => onSelect(point.id));
        return [button, point];
      });
      markers.replaceChildren(...elements.map(([button]) => button));
      draw();
      if (focusedId) {
        const replacement = elements.find(([button]) => button.dataset.pointId === focusedId)?.[0];
        if (replacement && !replacement.hidden) replacement.focus({ preventScroll: true });
      }
    }

    function beginPan(event) {
      if (event.button !== 0 || event.target.closest("button, .ambientia-map__legend")) return;
      dragging = { id: event.pointerId, x: event.clientX, y: event.clientY, view: { ...view }, moved: false };
    }

    function pan(event) {
      if (!dragging || dragging.id !== event.pointerId) return;
      const dx = event.clientX - dragging.x;
      const dy = event.clientY - dragging.y;
      if (!dragging.moved && Math.hypot(dx, dy) < 7) return;
      if (!dragging.moved) {
        scene.setPointerCapture(event.pointerId);
        scene.classList.add("ambientia-map__scene--dragging");
        dragging.moved = true;
      }
      const width = scene.clientWidth || 1;
      const height = scene.clientHeight || 1;
      view = bounded({
        ...dragging.view,
        x: dragging.view.x - dx * viewport.width / width,
        y: dragging.view.y - dy * viewport.height / height,
      });
      draw();
    }

    function endPan() {
      dragging = null;
      scene.classList.remove("ambientia-map__scene--dragging");
    }

    scene.addEventListener("pointerdown", beginPan);
    scene.addEventListener("pointermove", pan);
    scene.addEventListener("pointerup", endPan);
    scene.addEventListener("pointercancel", endPan);
    scene.addEventListener("lostpointercapture", endPan);

    const resize = typeof ResizeObserver === "function" ? new ResizeObserver(draw) : null;
    if (resize) resize.observe(scene);
    else window.addEventListener("resize", draw);
    draw();
    return {
      set,
      destroy() {
        dead = true;
        if (resize) resize.disconnect();
        else window.removeEventListener("resize", draw);
        map.remove();
      },
    };
  }

  window.AmbientiaMap = Object.freeze({ create });
})();
