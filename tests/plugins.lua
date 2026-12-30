-- Run against the deployed config with nvim --headless -i NONE '+luafile tests/plugins.lua' +qa!
local function check()
	local plugins = require("lazy.core.config").plugins
	local names = vim.tbl_keys(plugins)
	local errors = {}
	local notify = vim.notify
	vim.notify = function(msg, level, opts)
		if level == vim.log.levels.ERROR then
			table.insert(errors, tostring(msg))
		else
			notify(msg, level, opts)
		end
	end
	assert(vim.g.colors_name == "dynamic", "Unexpected startup colorscheme")
	require("lazy").load({ plugins = names })
	for name, plugin in pairs(plugins) do
		assert(plugin._.loaded and vim.fn.isdirectory(plugin.dir) == 1, name .. " failed to load")
	end
	for _, command in ipairs({ "LspInfo", "Mason", "Neotree", "Trouble", "DiffviewOpen", "Typr", "Markview" }) do
		assert(vim.fn.exists(":" .. command) == 2, "Missing command: " .. command)
	end
	require("fzf_lib")
	require("sqlite")
	local colors = vim.fn.getcompletion("", "color")
	for _, name in ipairs(colors) do
		vim.cmd.colorscheme(name)
	end
	vim.cmd.colorscheme("dynamic")
	local langs = require("nvim-treesitter.configs").get_ensure_installed_parsers()
	for _, lang in ipairs(langs) do
		local parser = assert(vim.treesitter.get_parser(0, lang), lang)
		assert(parser:parse()[1], "No syntax tree: " .. lang)
	end
	vim.wait(300, function() return #errors > 0 end)
	vim.notify = notify
	assert(#errors == 0, table.concat(errors, "\n"))
	io.stderr:write(("%d plugins, %d colorschemes, %d parsers passed\n"):format(#names, #colors, #langs))
end

local ok, err = xpcall(check, debug.traceback)
if not ok then
	io.stderr:write(err .. "\n")
	vim.cmd("cquit")
end
