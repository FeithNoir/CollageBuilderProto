(() => {
  "use strict";

  const KEY = "woodheart_collage_v1";
  const BG_CLASSES = {
    solid: "bg-solid",
    "grad-a": "bg-gradient-a",
    "grad-b": "bg-gradient-b",
    "grad-c": "bg-gradient-c",
    "grad-d": "bg-gradient-d",
    "grad-e": "bg-gradient-e",
  };
  const BG_PRESETS = {
    "grad-a": ["#ffe3ec", "#f0e9ff"],
    "grad-b": ["#e6f7ff", "#eafaf1"],
    "grad-c": ["#fef3c7", "#fee2e2"],
    "grad-d": ["#fef3c7", "#ede9fe"],
    "grad-e": ["#4c1d95", "#1e293b"],
  };

  const dom = Object.fromEntries(
    [
      "inputTitle", "collageTitle", "btnSaveConfig", "btnReset",
      "btnExport", "btnClear", "imgUpload", "uploadedCount",
      "stage", "canvasCard", "solidColorPicker", "gradientColorPicker",
      "solidColorInput", "gradientColorInput1", "gradientColorInput2"
    ].map(id => [id, document.getElementById(id)])
  );
  dom.bgButtons = document.querySelectorAll(".btn-bg-choice");

  let state = {
    title: "Tu título aquí",
    bg: "solid",
    solidColor: "#f8fafc",
    gradientColors: ["#ffe3ec", "#f0e9ff"],
    images: [],
  };

  const uid = () => "i" + Math.random().toString(36).slice(2, 9);

  const flash = (msg, dur = 1200) => {
    const el = Object.assign(document.createElement("div"), {
      textContent: msg,
      style: `
        position:fixed;right:18px;bottom:18px;background:rgba(0,0,0,0.7);
        color:#fff;padding:8px 12px;border-radius:8px;z-index:9999;
        transition:opacity 0.3s;
      `,
    });
    document.body.append(el);
    setTimeout(() => (el.style.opacity = "0"), dur);
    el.addEventListener("transitionend", () => el.remove());
  };

  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      flash("Guardado", 800);
    } catch {
      flash("Error guardando");
    }
  };

  const load = () => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) (state = JSON.parse(raw)), render();
    } catch (e) {
      console.error(e);
    }
  };

  const applyBackground = () => {
    const { bg, solidColor, gradientColors } = state;
    dom.canvasCard.classList.remove(...Object.values(BG_CLASSES));
    dom.canvasCard.classList.add(BG_CLASSES[bg]);
    dom.solidColorPicker.style.display = bg === "solid" ? "block" : "none";
    dom.gradientColorPicker.style.display = bg === "solid" ? "none" : "block";
    dom.canvasCard.style.setProperty("--bg-primary", solidColor);
    dom.canvasCard.style.setProperty("--grad-1", gradientColors[0]);
    dom.canvasCard.style.setProperty("--grad-2", gradientColors[1]);
  };

  const updateBgButtons = () =>
    dom.bgButtons.forEach(b => {
      const key = b.dataset.bg;
      b.style.background = key === "solid"
        ? state.solidColor
        : `linear-gradient(135deg, ${BG_PRESETS[key][0]}, ${BG_PRESETS[key][1]})`;
    });

  const render = () => {
    const { title, solidColor, gradientColors, images } = state;
    dom.collageTitle.textContent = title || "Tu título aquí";
    dom.inputTitle.value = title || "";
    dom.solidColorInput.value = solidColor;
    [dom.gradientColorInput1.value, dom.gradientColorInput2.value] = gradientColors;
    applyBackground();
    updateBgButtons();
    dom.stage.innerHTML = "";
    (images || []).forEach(img => createImage(img, false));
    dom.uploadedCount.textContent = `${images.length} imágenes`;
  };

  const createImage = (data, push = true) => {
    const w = Object.assign(document.createElement("div"), {
      className: "img-item",
      style: `
        left:${data.left || 50}px;
        top:${data.top || 50}px;
        width:${data.width || 180}px;
        z-index:${data.z || 10};
      `,
    });
    w.dataset.id = data.id;

    w.innerHTML = `
      <div class="img-controls" style="display:none">
        <button class="small" data-action="front">Delante</button>
        <button class="small" data-action="delete">Eliminar</button>
      </div>
      <img src="${data.dataURL}" draggable="false">
      <div class="resize-handle" title="Redimensionar">&#x2922;</div>
    `;

    const [controls, , handle] = w.children;
    dom.stage.appendChild(w);

    w.addEventListener("mouseenter", () => (controls.style.display = "flex"));
    w.addEventListener("mouseleave", () => (controls.style.display = "none"));
    w.addEventListener("dblclick", () => bringToFront(w));

    controls.addEventListener("click", e => {
      const action = e.target.dataset.action;
      if (action === "delete") {
        w.remove();
        state.images = state.images.filter(i => i.id !== data.id);
        save();
      } else if (action === "front") bringToFront(w);
    });

    makeDraggable(w);
    makeResizable(w, handle);

    if (push) {
      state.images.push({
        ...data,
        left: parseFloat(w.style.left),
        top: parseFloat(w.style.top),
        width: parseFloat(w.style.width),
        z: parseInt(w.style.zIndex, 10),
      });
      save();
      dom.uploadedCount.textContent = `${state.images.length} imágenes`;
    }
  };

  const bringToFront = w => {
    const maxZ = Math.max(...state.images.map(i => i.z || 0), 10);
    w.style.zIndex = maxZ + 1;
    state.images.find(i => i.id === w.dataset.id).z = maxZ + 1;
    save();
  };

  const makeDraggable = el => {
    let drag = false, sx, sy, ox, oy;
    el.addEventListener("pointerdown", e => {
      if (e.target.closest(".resize-handle, .img-controls")) return;
      drag = true;
      sx = e.clientX; sy = e.clientY;
      ox = el.offsetLeft; oy = el.offsetTop;
      bringToFront(el);
      el.setPointerCapture(e.pointerId);
    });
    window.addEventListener("pointermove", e => {
      if (!drag) return;
      el.style.left = `${ox + e.clientX - sx}px`;
      el.style.top = `${oy + e.clientY - sy}px`;
    });
    window.addEventListener("pointerup", () => {
      if (!drag) return;
      drag = false;
      const i = state.images.find(it => it.id === el.dataset.id);
      Object.assign(i, { left: el.offsetLeft, top: el.offsetTop });
      save();
    });
  };

  const makeResizable = (el, h) => {
    let resizing = false, sx, ow;
    h.addEventListener("pointerdown", e => {
      e.stopPropagation();
      resizing = true;
      sx = e.clientX; ow = el.offsetWidth;
      el.setPointerCapture(e.pointerId);
    });
    window.addEventListener("pointermove", e =>
      resizing && (el.style.width = `${Math.max(40, ow + e.clientX - sx)}px`)
    );
    window.addEventListener("pointerup", () => {
      if (!resizing) return;
      resizing = false;
      const i = state.images.find(it => it.id === el.dataset.id);
      i.width = el.offsetWidth;
      save();
    });
  };

  const fileToDataURL = file =>
    new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(r.result);
      r.onerror = rej;
      r.readAsDataURL(file);
    });

  const handleImageUpload = async e => {
    for (const f of e.target.files || [])
      if (f.type.startsWith("image/")) {
        const dataURL = await fileToDataURL(f);
        const img = new Image();
        img.onload = () =>
          createImage({
            id: uid(),
            dataURL,
            left: 40 + Math.random() * 100,
            top: 40,
            width: (img.naturalWidth / img.naturalHeight) * (dom.canvasCard.clientHeight * 0.7),
            z: 10 + state.images.length,
          });
        img.src = dataURL;
      }
    e.target.value = "";
  };

  const handleExport = async () => {
    if (!window.html2canvas)
      await new Promise((res, rej) => {
        const s = Object.assign(document.createElement("script"), {
          src: "https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js",
          onload: res,
          onerror: rej,
        });
        document.head.append(s);
      });

    const ctrls = document.querySelectorAll(".img-controls, .resize-handle");
    ctrls.forEach(c => (c.style.display = "none"));
    try {
      const canvas = await html2canvas(dom.canvasCard, { backgroundColor: null });
      const link = Object.assign(document.createElement("a"), {
        download: `${(state.title || "collage").replace(/\s+/g, "_")}.png`,
        href: canvas.toDataURL("image/png"),
      });
      link.click();
    } catch {
      flash("Error exportando");
    } finally {
      ctrls.forEach(c => (c.style.display = ""));
    }
  };

  const init = () => {
    dom.inputTitle.oninput = e => (state.title = e.target.value, dom.collageTitle.textContent = state.title);
    dom.bgButtons.forEach(b => b.onclick = e => {
      const key = e.target.dataset.bg;
      state.bg = key;
      if (BG_PRESETS[key]) state.gradientColors = [...BG_PRESETS[key]];
      applyBackground();
    });
    [dom.solidColorInput, dom.gradientColorInput1, dom.gradientColorInput2].forEach(el =>
      el.addEventListener("input", e => {
        const { id, value } = e.target;
        id === "solidColorInput"
          ? (state.solidColor = value, updateBgButtons())
          : id === "gradientColorInput1"
          ? (state.gradientColors[0] = value)
          : (state.gradientColors[1] = value);
        applyBackground();
      })
    );
    dom.imgUpload.onchange = handleImageUpload;
    dom.btnSaveConfig.onclick = save;
    dom.btnReset.onclick = () => (load(), flash("Recargado", 800));
    dom.btnClear.onclick = () =>
      confirm("¿Limpiar todo el collage?") &&
      ((state = {
        title: "Tu título aquí",
        bg: "solid",
        solidColor: "#f8fafc",
        gradientColors: ["#ffe3ec", "#f0e9ff"],
        images: [],
      }),
      save(),
      render());
    dom.btnExport.onclick = handleExport;
    load();
    if (!localStorage.getItem(KEY))
      (state.title = "Insert text here"), render(), save();
    updateBgButtons();
  };

  document.readyState === "loading"
    ? document.addEventListener("DOMContentLoaded", init)
    : init();
})();
