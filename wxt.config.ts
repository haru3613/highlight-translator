import { defineConfig } from "wxt";

export default defineConfig({
  manifest: {
    name: "Highlight Translator",
    description: "反白英文，立即翻譯、白話解釋、摘要或詢問內容。",
    permissions: ["storage"],
    host_permissions: ["https://api.openai.com/*"],
    action: {
      default_title: "Highlight Translator",
      default_popup: "options.html",
    },
  },
});
