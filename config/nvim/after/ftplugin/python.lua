-- Python has no block comments. Toggle each selected line instead.
vim.keymap.set("x", "gb", "<Plug>(comment_toggle_linewise_visual)", {
	buffer = true,
	desc = "Toggle Python comments on selected lines",
})
vim.b.undo_ftplugin = (vim.b.undo_ftplugin or "") .. " | silent! xunmap <buffer> gb"
