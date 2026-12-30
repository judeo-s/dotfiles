-- Run with the deployed configuration: nvim --headless -i NONE '+luafile tests/keymaps.lua' +qa!
vim.opt.clipboard = ""
local function check(keys, before, after)
	vim.api.nvim_buf_set_lines(0, 0, -1, false, before)
	vim.cmd("normal! gg0")
	vim.cmd.normal({ keys, bang = false })
	local actual = vim.api.nvim_buf_get_lines(0, 0, -1, false)
	assert(vim.deep_equal(actual, after), vim.bo.filetype .. " " .. keys .. ": " .. vim.inspect(actual))
	vim.cmd.normal({ vim.keycode("<Esc>"), bang = true })
end

local ok, err = pcall(function()
	vim.fn.setreg('"', "Z")
	check("4lv$p", { "abcdef" }, { "abcdZ" })
	assert(vim.fn.getreg('"') == "Z")
	vim.bo.filetype = "python"
	for _, keys in ipairs({ "Vjgc", "Vjgb", "gbj", "2gbc" }) do
		check(keys, { "a", "b" }, { "# a", "# b" })
		check(keys, { "# a", "# b" }, { "a", "b" })
	end
	check("V mp", { "x=1", "y=2" }, { "x = 1", "y=2" })
	vim.bo.filetype = "c"
	check("Vjgb", { "a", "b" }, { "/* a", "b */" })
	assert(type(require("window-picker").pick_window) == "function")
end)
if not ok then
	vim.api.nvim_err_writeln(tostring(err))
	vim.cmd("cquit")
end
