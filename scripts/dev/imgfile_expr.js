// For every photo on the page: how wide it is displayed, how many pixels that
// needs on this screen, the real pixel width of the file the browser chose and
// that file's weight. A photo shown from a file with too few pixels is marked
// SOFT. Run with cdp_eval.mjs, at DPR=1 and DPR=2 (see README.md).
(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  document
    .querySelectorAll(".sections--hidden")
    .forEach((e) => e.classList.remove("sections--hidden"));
  const max = document.documentElement.scrollHeight;
  for (let y = 0; y < max; y += 600) {
    scrollTo({ top: y, behavior: "instant" });
    await sleep(150);
  }
  scrollTo({ top: 0, behavior: "instant" });
  await sleep(900);
  await Promise.all(
    [...document.images].map((i) =>
      i.complete
        ? 0
        : new Promise((r) => {
            i.onload = i.onerror = r;
            setTimeout(r, 3000);
          }),
    ),
  );
  const out = [];
  let total = 0;
  for (const img of document.querySelectorAll("img")) {
    const src = img.currentSrc || "";
    if (!src || src.endsWith(".svg")) continue;
    // Loaded on its own, the file reports its real width. (On the page,
    // naturalWidth is the width given in `sizes`, not the file's.)
    const probe = new Image();
    probe.src = src;
    await probe.decode().catch(() => {});
    const bytes = (await (await fetch(src)).blob()).size;
    total += bytes;
    const cs = getComputedStyle(img);
    const box = img.getBoundingClientRect();
    const shownWidth =
      box.width -
      parseFloat(cs.paddingLeft) -
      parseFloat(cs.paddingRight) -
      parseFloat(cs.borderLeftWidth) -
      parseFloat(cs.borderRightWidth);
    const shownHeight =
      box.height -
      parseFloat(cs.paddingTop) -
      parseFloat(cs.paddingBottom) -
      parseFloat(cs.borderTopWidth) -
      parseFloat(cs.borderBottomWidth);
    // A photo that fills its frame and is cropped (object-fit: cover) is
    // scaled by whichever side needs more pixels.
    const scale =
      cs.objectFit === "cover"
        ? Math.max(shownWidth / probe.naturalWidth, shownHeight / probe.naturalHeight)
        : shownWidth / probe.naturalWidth;
    const needs = Math.round(probe.naturalWidth * scale * devicePixelRatio);
    out.push(
      [
        (img.getAttribute("alt") || "").slice(0, 40).padEnd(40),
        "shown " + String(Math.round(shownWidth)).padStart(4),
        "needs " + String(needs).padStart(4),
        "file " + String(probe.naturalWidth).padStart(4),
        String(Math.round(bytes / 1024)).padStart(4) + "KB",
        probe.naturalWidth < needs * 0.98 ? "SOFT" : "",
      ].join(" | "),
    );
  }
  return `screen density ${devicePixelRatio}, window ${innerWidth}px, photos ${Math.round(total / 1024)}KB\n${out.join("\n")}`;
})();
