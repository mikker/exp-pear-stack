vim.lsp.set_log_level("off")

local lspconfig = require("lspconfig")
lspconfig.vtsls.setup({
  autostart = false,
})