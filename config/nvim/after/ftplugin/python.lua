-- Python has no block comments. Toggle each selected line instead.
vim.keymap.set("n", "gbc", "gcc", { buffer = true, remap = true, desc = "Toggle Python line comment" })
vim.keymap.set("n", "gb", "<Plug>(comment_toggle_linewise)", { buffer = true, desc = "Toggle Python comments" })
vim.keymap.set("x", "gb", "<Plug>(comment_toggle_linewise_visual)", {
	buffer = true,
	desc = "Toggle Python comments on selected lines",
})
vim.b.undo_ftplugin = (vim.b.undo_ftplugin or "")
	.. "|silent! xunmap <buffer> gb|silent! nunmap <buffer> gbc|silent! nunmap <buffer> gb"
