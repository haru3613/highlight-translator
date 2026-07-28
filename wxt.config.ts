import { defineConfig } from "wxt";

export default defineConfig({
  manifest: {
    name: "Highlight Translator",
    description: "反白英文，立即翻譯、白話解釋、摘要或詢問內容。",
    icons: {
      16: "/icon-16.png",
      32: "/icon-32.png",
      48: "/icon-48.png",
      128: "/icon-128.png",
    },
    permissions: ["storage"],
    host_permissions: ["https://api.openai.com/*"],
    action: {
      default_title: "Highlight Translator",
      default_popup: "options.html",
      default_icon: {
        16: "/icon-16.png",
        32: "/icon-32.png",
      },
    },
  },
});
