// Browser-only test host: MCP calls are forwarded to a real stdio server.
import { AppBridge, PostMessageTransport } from "@modelcontextprotocol/ext-apps/app-bridge";

const iframe = document.getElementById("widget");
const query = new URLSearchParams(location.search);
const chat = query.get("chat") ?? "preview-a";
const supportsContext = query.get("context") !== "off";
const endpoint = path => `${path}?chat=${encodeURIComponent(chat)}`;
document.getElementById("chat").textContent = chat;
let displayMode = "inline";
let inlineHeight = 380;
const availableDisplayModes = ["inline", "fullscreen"];
const initialDeepLink = query.has("path") ? { "openai/deepLink": { url: query.get("path") } } : {};
const bridge = new AppBridge(null, { name: "Tester local protocol harness", version: "1.0.0" }, { serverTools: {}, message: { text: {} }, ...(supportsContext ? { updateModelContext: { text: {} } } : {}) }, {
  hostContext: { displayMode, availableDisplayModes, ...initialDeepLink },
});
document.getElementById("test-deep-link").onclick = () => {
  bridge.setHostContext({ "openai/deepLink": { url: document.getElementById("deep-link-path").value } });
};
document.getElementById("toggle-display").onclick = () => {
  displayMode = displayMode === "inline" ? "fullscreen" : "inline";
  bridge.setHostContext({ displayMode, availableDisplayModes });
  document.body.dataset.displayMode = displayMode;
  iframe.style.height = displayMode === "inline" ? `${inlineHeight}px` : "";
  document.getElementById("toggle-display").textContent = displayMode === "inline" ? "测试展开模式" : "测试收起模式";
};
bridge.onsizechange = ({ height }) => {
  if (displayMode === "inline" && Number.isFinite(height) && height > 0) {
    inlineHeight = height;
    iframe.style.height = `${height}px`;
  }
};
bridge.oncalltool = async params => {
  const response = await fetch(endpoint("/call"), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(params) });
  const result = await response.json();
  document.getElementById("calls").textContent = String(Number(document.getElementById("calls").textContent) + 1);
  return result;
};
bridge.onupdatemodelcontext = async params => {
  const response = await fetch(endpoint("/context"), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(params) });
  const receipt = await response.json();
  if (!response.ok) throw new Error(receipt.error ?? "Context update rejected");
  document.getElementById("context-calls").textContent = String(Number(document.getElementById("context-calls").textContent) + 1);
  document.getElementById("model-context").textContent = JSON.stringify(params, null, 2);
  return receipt;
};
bridge.onmessage = async params => {
  const response = await fetch(endpoint("/message"), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(params) });
  const receipt = await response.json();
  if (!receipt.isError) document.getElementById("message").textContent = params.content.filter(item => item.type === "text").map(item => item.text).join("\n");
  return receipt;
};
bridge.oninitialized = async () => {
  document.getElementById("connection").dataset.appModes = JSON.stringify(bridge.getAppCapabilities()?.availableDisplayModes ?? []);
  await bridge.sendToolInput({ arguments: {} });
  const response = await fetch(endpoint("/initial"));
  await bridge.sendToolResult(await response.json());
  document.getElementById("connection").textContent = "已连接";
};
await bridge.connect(new PostMessageTransport(iframe.contentWindow, iframe.contentWindow));
iframe.src = "/widget";
