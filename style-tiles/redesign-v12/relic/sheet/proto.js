/* relic · the drawing sheet: the same art as ../proto.js, alone and large, for judging the skull.
   node style-tiles/redesign-v12/capture.mjs relic/sheet --port 8942 --shots ws2 --clip 0,0,720,900 */
window.__proto = async () => {
  for (const f of ['proto.css']) {
    const st = document.createElement('style');
    st.textContent = await (await fetch('/style-tiles/redesign-v12/relic/' + f)).text();
    document.head.appendChild(st);
  }
  (0, eval)(await (await fetch('/style-tiles/redesign-v12/relic/proto.js')).text());
  window.__relic.sheet();
};
