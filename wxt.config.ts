import { defineConfig } from "wxt";

export default defineConfig({
  manifest: {
    name: "Highlight Translator",
    description: "反白英文，使用自己的 OpenAI API key 翻譯成繁體中文。",
    permissions: ["storage"],
    host_permissions: ["https://api.openai.com/*"],
    action: {
      default_title: "Highlight Translator",
      default_popup: "options.html",
    },
  },
});
