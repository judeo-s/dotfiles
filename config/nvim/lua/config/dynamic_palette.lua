-- Loads the current Caelestia / Hyprland colour palette and watches it for
-- changes so the "dynamic" colorscheme can follow live theme switches.
local M = {}

local uv = vim.uv or vim.loop

local function home()
	return vim.env.HOME or vim.fn.expand("~")
end

local function config_dir()
	return vim.env.XDG_CONFIG_HOME or (home() .. "/.config")
end

local function state_dir()
	return vim.env.XDG_STATE_HOME or (home() .. "/.local/state")
end

local hypr_palette_path = config_dir() .. "/hypr/scheme/current.lua"
local scheme_json_path = state_dir() .. "/caelestia/scheme.json"

-- Fallback palette used when Caelestia has not generated any theme files yet.
-- Mirrors the Material 3 / Catppuccin role names Caelestia exports.
local FALLBACK = {
	background = "1e1e2e",
	onBackground = "cdd6f4",
	surface = "1e1e2e",
	surfaceDim = "181825",
	surfaceBright = "585b70",
	surfaceContainerLowest = "11111b",
	surfaceContainerLow = "181825",
	surfaceContainer = "313244",
	surfaceContainerHigh = "45475a",
	surfaceContainerHighest = "585b70",
	onSurface = "cdd6f4",
	surfaceVariant = "45475a",
	onSurfaceVariant = "bac2de",
	outline = "6c7086",
	outlineVariant = "45475a",
	inverseSurface = "cdd6f4",
	inverseOnSurface = "313244",
	primary = "cba6f7",
	onPrimary = "1e1e2e",
	primaryContainer = "cba6f7",
	onPrimaryContainer = "1e1e2e",
	secondary = "89b4fa",
	onSecondary = "1e1e2e",
	secondaryContainer = "313244",
	onSecondaryContainer = "cdd6f4",
	tertiary = "94e2d5",
	onTertiary = "1e1e2e",
	tertiaryContainer = "313244",
	onTertiaryContainer = "cdd6f4",
	error = "f38ba8",
	onError = "1e1e2e",
	errorContainer = "313244",
	onErrorContainer = "f38ba8",
	rosewater = "f5e0dc",
	flamingo = "f2cdcd",
	pink = "f5c2e7",
	mauve = "cba6f7",
	red = "f38ba8",
	maroon = "eba0ac",
	peach = "fab387",
	yellow = "f9e2af",
	green = "a6e3a1",
	teal = "94e2d5",
	sky = "89dceb",
	sapphire = "74c7ec",
	blue = "89b4fa",
	lavender = "b4befe",
	text = "cdd6f4",
	subtext1 = "bac2de",
	subtext0 = "a6adc8",
	overlay2 = "9399b2",
	overlay1 = "7f849c",
	overlay0 = "6c7086",
	surface2 = "585b70",
	surface1 = "45475a",
	surface0 = "313244",
	base = "1e1e2e",
	mantle = "181825",
	crust = "11111b",
	term0 = "45475a",
	term1 = "f38ba8",
	term2 = "a6e3a1",
	term3 = "f9e2af",
	term4 = "89b4fa",
	term5 = "f5c2e7",
	term6 = "94e2d5",
	term7 = "bac2de",
	term8 = "585b70",
	term9 = "f38ba8",
	term10 = "a6e3a1",
	term11 = "f9e2af",
	term12 = "89b4fa",
	term13 = "f5c2e7",
	term14 = "94e2d5",
	term15 = "a6adc8",
}

local function valid_hex(value)
	return type(value) == "string" and value:lower():match("^#?%x%x%x%x%x%x$") ~= nil
end

local function merge_palette(target, source)
	if type(source) ~= "table" then
		return
	end
	for key, value in pairs(source) do
		if type(key) == "string" and valid_hex(value) then
			target[key] = value:gsub("#", ""):lower()
		end
	end
end

local function luminance(hex)
	local r = tonumber(hex:sub(1, 2), 16) / 255
	local g = tonumber(hex:sub(3, 4), 16) / 255
	local b = tonumber(hex:sub(5, 6), 16) / 255
	local function linear(c)
		if c <= 0.03928 then
			return c / 12.92
		end
		return ((c + 0.055) / 1.055) ^ 2.4
	end
	return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
end

function M.load()
	local palette = vim.deepcopy(FALLBACK)
	local mode = nil

	-- Caelestia state has the light/dark mode plus the full palette; it fills in
	-- any role that the Hyprland file does not carry.
	local json_file = io.open(scheme_json_path, "r")
	if json_file then
		local content = json_file:read("*a")
		json_file:close()
		local ok, data = pcall(vim.json.decode, content)
		if ok and type(data) == "table" then
			merge_palette(palette, data.colours)
			if data.mode == "light" or data.mode == "dark" then
				mode = data.mode
			end
		end
	end

	-- The Hyprland palette is the palette currently applied to the compositor,
	-- so it takes precedence over the cached state file.
	local hypr_loaded = false
	local chunk = loadfile(hypr_palette_path)
	if chunk then
		local ok, colours = pcall(chunk)
		if ok and type(colours) == "table" then
			merge_palette(palette, colours)
			hypr_loaded = true
		end
	end

	if hypr_loaded or not mode then
		mode = luminance(palette.background or FALLBACK.background) > 0.5 and "light" or "dark"
	end

	return palette, mode
end

function M.signature()
	local parts = {}
	for _, path in ipairs({ scheme_json_path, hypr_palette_path }) do
		local stat = uv.fs_stat(path)
		if stat then
			parts[#parts + 1] = string.format("%d:%d:%d:%d", stat.ino or 0, stat.mtime.sec, stat.mtime.nsec or 0, stat.size)
		else
			parts[#parts + 1] = "-"
		end
	end
	return table.concat(parts, "|")
end

local function reload_if_dynamic()
	if vim.g.colors_name ~= "dynamic" then
		return
	end
	local signature = M.signature()
	if signature == M._last_signature then
		return
	end
	M._last_signature = signature
	local ok, err = pcall(vim.cmd.colorscheme, "dynamic")
	if not ok then
		vim.notify("dynamic colorscheme reload failed: " .. tostring(err), vim.log.levels.WARN)
	end
end

function M.mark_loaded()
	M._last_signature = M.signature()
end

function M.watch()
	if M._watcher_started then
		return
	end
	M._watcher_started = true

	local group = vim.api.nvim_create_augroup("DynamicColorscheme", { clear = true })
	vim.api.nvim_create_autocmd({ "FocusGained", "VimResume" }, {
		group = group,
		callback = reload_if_dynamic,
		desc = "Reload dynamic colorscheme if the Hyprland palette changed",
	})

	local timers = {}
	local handles = {}
	local function schedule_reload()
		if timers.reload then
			return
		end
		timers.reload = vim.defer_fn(function()
			timers.reload = nil
			reload_if_dynamic()
		end, 150)
	end

	-- Watch the directories, not the files: Caelestia replaces palette files
	-- atomically (rename), which would detach a watch on the old inode.
	local watched = {}
	for _, path in ipairs({ hypr_palette_path, scheme_json_path }) do
		local dir = vim.fs.dirname(path)
		local stat = uv.fs_stat(dir)
		if stat and stat.type == "directory" and not watched[dir] then
			watched[dir] = true
			local handle = uv.new_fs_event()
			if handle then
				local ok = pcall(function()
					handle:start(dir, {}, vim.schedule_wrap(schedule_reload))
				end)
				if ok then
					handles[#handles + 1] = handle
				else
					pcall(function()
						handle:close()
					end)
				end
			end
		end
	end

	vim.api.nvim_create_autocmd("VimLeavePre", {
		group = group,
		callback = function()
			if timers.reload then
				pcall(vim.fn.timer_stop, timers.reload)
				timers.reload = nil
			end
			for _, handle in ipairs(handles) do
				pcall(function()
					handle:stop()
					handle:close()
				end)
			end
			handles = {}
			M._watcher_started = false
		end,
	})
end

return M
