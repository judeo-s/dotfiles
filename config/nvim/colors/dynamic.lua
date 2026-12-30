-- Dynamic colorscheme generated from the active Caelestia / Hyprland palette.
-- Re-applies itself whenever the compositor theme changes.
local palette_module = require("config.dynamic_palette")
local p, mode = palette_module.load()

local bg = p.background
local dark = mode ~= "light"

local function hex_to_rgb(hex)
	hex = (hex or ""):gsub("#", "")
	return tonumber(hex:sub(1, 2), 16) / 255 or 0,
		tonumber(hex:sub(3, 4), 16) / 255 or 0,
		tonumber(hex:sub(5, 6), 16) / 255 or 0
end

local function rgb_to_hsl(r, g, b)
	local max, min = math.max(r, g, b), math.min(r, g, b)
	local l = (max + min) / 2
	local h, s = 0, 0
	if max ~= min then
		local d = max - min
		s = l > 0.5 and d / (2 - max - min) or d / (max + min)
		if max == r then
			h = (g - b) / d + (g < b and 6 or 0)
		elseif max == g then
			h = (b - r) / d + 2
		else
			h = (r - g) / d + 4
		end
		h = h / 6
	end
	return h, s, l
end

local function hue_to_rgb(p_, q, t)
	if t < 0 then
		t = t + 1
	elseif t > 1 then
		t = t - 1
	end
	if t < 1 / 6 then
		return p_ + (q - p_) * 6 * t
	elseif t < 1 / 2 then
		return q
	elseif t < 2 / 3 then
		return p_ + (q - p_) * (2 / 3 - t) * 6
	end
	return p_
end

local function hsl_to_hex(h, s, l)
	h = h % 1
	local r, g, b
	if s == 0 then
		r, g, b = l, l, l
	else
		local q = l < 0.5 and l * (1 + s) or l + s - l * s
		local p_ = 2 * l - q
		r = hue_to_rgb(p_, q, h + 1 / 3)
		g = hue_to_rgb(p_, q, h)
		b = hue_to_rgb(p_, q, h - 1 / 3)
	end
	return string.format("#%02x%02x%02x", math.floor(r * 255 + 0.5), math.floor(g * 255 + 0.5), math.floor(b * 255 + 0.5))
end

local function mix(a, b, t)
	a = a:gsub("#", "")
	b = b:gsub("#", "")
	local function component(value, offset)
		return tonumber(value:sub(offset, offset + 1), 16) or 0
	end
	local r = math.floor(component(a, 1) * (1 - t) + component(b, 1) * t + 0.5)
	local g = math.floor(component(a, 3) * (1 - t) + component(b, 3) * t + 0.5)
	local bl = math.floor(component(a, 5) * (1 - t) + component(b, 5) * t + 0.5)
	return string.format("#%02x%02x%02x", r, g, bl)
end

local function luminance(hex)
	local r, g, b = hex_to_rgb(hex)
	local function linear(v)
		if v <= 0.03928 then
			return v / 12.92
		end
		return ((v + 0.055) / 1.055) ^ 2.4
	end
	return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
end

local function contrast(a, b)
	local l1, l2 = luminance(a), luminance(b)
	if l1 < l2 then
		l1, l2 = l2, l1
	end
	return (l1 + 0.05) / (l2 + 0.05)
end

-- Anchor the syntax hue wheel to the theme's main accent hue so the palette
-- rotates with the wallpaper while keeping every token family distinct.
local function base_hue()
	for _, key in ipairs({ "primary", "secondary", "tertiary" }) do
		local hex = p[key]
		if hex then
			local h, s, l = rgb_to_hsl(hex_to_rgb(hex))
			if s >= 0.18 and l > 0.12 and l < 0.92 then
				return h * 360
			end
		end
	end
	return 267
end

local H = base_hue()

-- Produce a saturated, readable colour at a given hue. The target contrast
-- keeps syntax legible even when the theme itself is low-contrast.
local function color_at(hue, sat, light, min_contrast)
	hue = ((hue % 360) + 360) % 360 / 360
	local l = light
	local target = min_contrast or 4.8
	local col = hsl_to_hex(hue, sat, l)
	local step = dark and 0.025 or -0.025
	local tries = 0
	while contrast(col, bg) < target and tries < 28 do
		l = math.max(0.18, math.min(0.9, l + step))
		col = hsl_to_hex(hue, sat, l)
		tries = tries + 1
	end
	return col
end

local function accent(offset)
	return color_at(H + offset, 0.86, dark and 0.67 or 0.37)
end

local function semantic(hue)
	return color_at(hue, 0.88, dark and 0.66 or 0.38)
end

local c = {}
for key, value in pairs(p) do
	c[key] = "#" .. value
end

-- Vivid syntax accents derived from the theme's hue rather than the flattened
-- pastel tones Caelestia exports for Material roles.
local accents = {
	red = accent(0),
	maroon = accent(350),
	peach = accent(36),
	yellow = accent(72),
	green = accent(144),
	teal = accent(166),
	sky = accent(180),
	sapphire = accent(198),
	blue = accent(216),
	lavender = accent(250),
	mauve = accent(288),
	pink = accent(324),
	flamingo = accent(336),
	rosewater = accent(348),
}
for key, value in pairs(accents) do
	c[key] = value
end

-- Fixed semantic colours for diagnostics, diffs, and git signs so meaning
-- stays recognizable regardless of the wallpaper hue.
local sem = {
	red = semantic(0),
	orange = semantic(35),
	yellow = semantic(50),
	green = semantic(135),
	cyan = semantic(185),
	blue = semantic(215),
	magenta = semantic(300),
}
local comment_fg = color_at(H + 288, 0.20, dark and 0.62 or 0.42, 4.0)
local visual_bg = mix(bg, p.primary, dark and 0.32 or 0.26)
local cursorline_bg = mix(bg, p.onSurface, dark and 0.07 or 0.05)

vim.cmd("hi clear")
if vim.fn.exists("syntax_on") == 1 then
	vim.cmd("syntax reset")
end
vim.o.termguicolors = true
vim.o.background = mode
vim.g.colors_name = "dynamic"

for i = 0, 15 do
	local term = p["term" .. i]
	if term then
		vim.g["terminal_color_" .. i] = "#" .. term
	end
end

local groups = {
	-- Editor UI -----------------------------------------------------------
	Normal = { fg = c.onSurface, bg = c.background },
	NormalNC = { fg = c.onSurface, bg = c.background },
	NormalFloat = { fg = c.onSurface, bg = c.surfaceContainer },
	FloatBorder = { fg = c.outline, bg = c.surfaceContainer },
	FloatTitle = { fg = c.primary, bg = c.surfaceContainer, bold = true },
	FloatFooter = { fg = c.onSurfaceVariant, bg = c.surfaceContainer },
	MsgArea = { fg = c.onSurface, bg = c.background },
	MsgSeparator = { fg = c.outline, bg = c.background },
	Cursor = { fg = c.background, bg = c.primary },
	lCursor = { fg = c.background, bg = c.primary },
	CursorIM = { fg = c.background, bg = c.primary },
	TermCursor = { fg = c.background, bg = c.primary },
	TermCursorNC = { fg = c.background, bg = c.outline },
	CursorLine = { bg = cursorline_bg },
	CursorColumn = { bg = cursorline_bg },
	ColorColumn = { bg = cursorline_bg },
	CursorLineNr = { fg = c.primary, bold = true },
	CursorLineSign = { fg = c.primary, bg = cursorline_bg },
	LineNr = { fg = c.outline },
	LineNrAbove = { fg = c.outlineVariant },
	LineNrBelow = { fg = c.outlineVariant },
	SignColumn = { fg = c.outline, bg = c.background },
	FoldColumn = { fg = c.outline, bg = c.background },
	Folded = { fg = c.onSurfaceVariant, bg = c.surfaceContainer },
	VertSplit = { fg = c.outlineVariant, bg = c.background },
	WinSeparator = { fg = c.outlineVariant, bg = c.background },
	StatusLine = { fg = c.onSurface, bg = c.surfaceContainerHigh },
	StatusLineNC = { fg = c.onSurfaceVariant, bg = c.surfaceContainerLow },
	StatusLineTerm = { fg = c.onSurface, bg = c.surfaceContainerHigh },
	StatusLineTermNC = { fg = c.onSurfaceVariant, bg = c.surfaceContainerLow },
	TabLine = { fg = c.onSurfaceVariant, bg = c.surfaceContainerLow },
	TabLineFill = { fg = c.onSurfaceVariant, bg = c.background },
	TabLineSel = { fg = c.primary, bg = c.background, bold = true },
	WinBar = { fg = c.onSurface, bg = c.background },
	WinBarNC = { fg = c.onSurfaceVariant, bg = c.background },
	WildMenu = { fg = c.onPrimary, bg = c.primary },
	Pmenu = { fg = c.onSurface, bg = c.surfaceContainer },
	PmenuSel = { fg = c.onPrimaryContainer, bg = c.primaryContainer, bold = true },
	PmenuKind = { fg = c.primary, bg = c.surfaceContainer },
	PmenuKindSel = { fg = c.onPrimaryContainer, bg = c.primaryContainer },
	PmenuExtra = { fg = c.onSurfaceVariant, bg = c.surfaceContainer },
	PmenuExtraSel = { fg = c.onPrimaryContainer, bg = c.primaryContainer },
	PmenuSbar = { bg = c.surfaceContainerHigh },
	PmenuThumb = { bg = c.outline },
	PmenuBorder = { fg = c.outline, bg = c.surfaceContainer },
	Visual = { bg = visual_bg },
	VisualNOS = { bg = visual_bg },
	Search = { fg = c.onPrimary, bg = c.primary },
	IncSearch = { fg = c.onSecondary, bg = c.secondary },
	CurSearch = { fg = c.onSecondary, bg = c.secondary },
	Substitute = { fg = c.onTertiary, bg = c.tertiary },
	MatchParen = { fg = c.primary, bg = c.surfaceContainerHighest, bold = true },
	Directory = { fg = c.blue },
	Title = { fg = c.primary, bold = true },
	NonText = { fg = c.outlineVariant },
	EndOfBuffer = { fg = c.surfaceContainerHigh },
	Whitespace = { fg = c.surfaceContainerHigh },
	SpecialKey = { fg = c.outline },
	Conceal = { fg = c.outline },
	ModeMsg = { fg = c.onSurface, bold = true },
	MoreMsg = { fg = sem.green },
	Question = { fg = sem.green },
	ErrorMsg = { fg = sem.red, bold = true },
	WarningMsg = { fg = sem.yellow },
	QuickFixLine = { bg = c.surfaceContainerHigh },
	Todo = { fg = c.background, bg = c.yellow, bold = true },
	Underlined = { fg = c.blue, underline = true },
	SpellBad = { sp = c.error, undercurl = true },
	SpellCap = { sp = c.yellow, undercurl = true },
	SpellRare = { sp = c.teal, undercurl = true },
	SpellLocal = { sp = c.blue, undercurl = true },

	-- Syntax ---------------------------------------------------------------
	Comment = { fg = comment_fg, italic = true },
	SpecialComment = { fg = comment_fg, italic = true, bold = true },
	Constant = { fg = c.peach },
	String = { fg = c.green },
	Character = { fg = c.green },
	Number = { fg = c.peach },
	Float = { fg = c.peach },
	Boolean = { fg = c.red },
	Identifier = { fg = c.onSurface },
	Function = { fg = c.blue },
	Statement = { fg = c.mauve, bold = true },
	Conditional = { fg = c.mauve, bold = true },
	Repeat = { fg = c.mauve, bold = true },
	Label = { fg = c.pink },
	Operator = { fg = c.sky },
	Keyword = { fg = c.mauve, bold = true },
	Exception = { fg = c.mauve, bold = true },
	PreProc = { fg = c.pink },
	Include = { fg = c.pink },
	Define = { fg = c.pink },
	Macro = { fg = c.pink },
	PreCondit = { fg = c.pink },
	Type = { fg = c.yellow, bold = true },
	StorageClass = { fg = c.yellow, bold = true },
	Structure = { fg = c.yellow, bold = true },
	Typedef = { fg = c.yellow, bold = true },
	Special = { fg = c.lavender },
	SpecialChar = { fg = c.pink },
	Tag = { fg = c.mauve },
	Delimiter = { fg = c.onSurfaceVariant },
	Error = { fg = sem.red },
	Debug = { fg = c.peach },

	-- Diffs / git ----------------------------------------------------------
	DiffAdd = { bg = mix(bg, sem.green, 0.20) },
	DiffChange = { bg = mix(bg, sem.yellow, 0.16) },
	DiffDelete = { fg = sem.red, bg = mix(bg, sem.red, 0.20) },
	DiffText = { bg = mix(bg, sem.yellow, 0.40) },
	Added = { fg = sem.green },
	Changed = { fg = sem.yellow },
	Removed = { fg = sem.red },
	diffAdded = { fg = sem.green },
	diffRemoved = { fg = sem.red },
	diffChanged = { fg = sem.yellow },
	diffFile = { fg = sem.blue, bold = true },
	diffNewFile = { fg = sem.green, bold = true },
	diffOldFile = { fg = sem.red, bold = true },
	diffIndexLine = { fg = c.mauve },
	diffLine = { fg = c.outline },
	GitSignsAdd = { fg = sem.green },
	GitSignsChange = { fg = sem.yellow },
	GitSignsDelete = { fg = sem.red },
	GitSignsTopdelete = { fg = sem.red },
	GitSignsChangedelete = { fg = sem.yellow },
	GitSignsUntracked = { fg = c.overlay2 },
	GitSignsAddLn = { fg = sem.green },
	GitSignsChangeLn = { fg = sem.yellow },
	GitSignsDeleteLn = { fg = sem.red },
	GitSignsAddInline = { bg = mix(bg, sem.green, 0.40) },
	GitSignsChangeInline = { bg = mix(bg, sem.yellow, 0.40) },
	GitSignsDeleteInline = { bg = mix(bg, sem.red, 0.40) },
	GitSignsCurrentLineBlame = { fg = c.outline, italic = true },

	-- Diagnostics / LSP ----------------------------------------------------
	DiagnosticError = { fg = sem.red },
	DiagnosticWarn = { fg = sem.yellow },
	DiagnosticInfo = { fg = sem.blue },
	DiagnosticHint = { fg = sem.cyan },
	DiagnosticOk = { fg = sem.green },
	DiagnosticVirtualTextError = { fg = sem.red, bg = mix(bg, sem.red, 0.15) },
	DiagnosticVirtualTextWarn = { fg = sem.yellow, bg = mix(bg, sem.yellow, 0.15) },
	DiagnosticVirtualTextInfo = { fg = sem.blue, bg = mix(bg, sem.blue, 0.15) },
	DiagnosticVirtualTextHint = { fg = sem.cyan, bg = mix(bg, sem.cyan, 0.15) },
	DiagnosticVirtualTextOk = { fg = sem.green, bg = mix(bg, sem.green, 0.15) },
	DiagnosticUnderlineError = { sp = sem.red, undercurl = true },
	DiagnosticUnderlineWarn = { sp = sem.yellow, undercurl = true },
	DiagnosticUnderlineInfo = { sp = sem.blue, undercurl = true },
	DiagnosticUnderlineHint = { sp = sem.cyan, undercurl = true },
	DiagnosticUnderlineOk = { sp = sem.green, undercurl = true },
	DiagnosticFloatingError = { fg = sem.red, bg = c.surfaceContainer },
	DiagnosticFloatingWarn = { fg = sem.yellow, bg = c.surfaceContainer },
	DiagnosticFloatingInfo = { fg = sem.blue, bg = c.surfaceContainer },
	DiagnosticFloatingHint = { fg = sem.cyan, bg = c.surfaceContainer },
	DiagnosticFloatingOk = { fg = sem.green, bg = c.surfaceContainer },
	DiagnosticSignError = { fg = sem.red, bg = c.background },
	DiagnosticSignWarn = { fg = sem.yellow, bg = c.background },
	DiagnosticSignInfo = { fg = sem.blue, bg = c.background },
	DiagnosticSignHint = { fg = sem.cyan, bg = c.background },
	DiagnosticSignOk = { fg = sem.green, bg = c.background },
	DiagnosticUnnecessary = { fg = c.outline },
	DiagnosticDeprecated = { sp = c.outline, strikethrough = true },
	LspReferenceText = { bg = c.surfaceContainerHighest },
	LspReferenceRead = { bg = c.surfaceContainerHighest },
	LspReferenceWrite = { bg = c.surfaceContainerHighest, underline = true },
	LspInlayHint = { fg = c.outline, bg = c.surfaceContainerLow, italic = true },
	LspSignatureActiveParameter = { fg = c.primary, bold = true },
	LspCodeLens = { fg = c.outline, italic = true },
	LspCodeLensSeparator = { fg = c.outlineVariant },

	-- Treesitter -----------------------------------------------------------
	["@variable"] = { fg = c.onSurface },
	["@variable.builtin"] = { fg = c.red },
	["@variable.parameter"] = { fg = c.peach },
	["@variable.member"] = { fg = c.sky },
	["@constant"] = { fg = c.peach },
	["@constant.builtin"] = { fg = c.peach },
	["@constant.macro"] = { fg = c.peach },
	["@module"] = { fg = c.lavender },
	["@namespace"] = { fg = c.lavender },
	["@label"] = { fg = c.primary },
	["@keyword"] = { fg = c.mauve, bold = true },
	["@keyword.function"] = { fg = c.mauve, bold = true },
	["@keyword.return"] = { fg = c.mauve, bold = true },
	["@keyword.operator"] = { fg = c.sky },
	["@keyword.conditional"] = { fg = c.mauve, bold = true },
	["@keyword.repeat"] = { fg = c.mauve, bold = true },
	["@keyword.import"] = { fg = c.pink, bold = true },
	["@keyword.exception"] = { fg = c.mauve, bold = true },
	["@function"] = { fg = c.blue },
	["@function.builtin"] = { fg = c.sky },
	["@function.call"] = { fg = c.blue },
	["@function.method"] = { fg = c.blue },
	["@function.macro"] = { fg = c.pink },
	["@constructor"] = { fg = c.yellow },
	["@operator"] = { fg = c.sky },
	["@property"] = { fg = c.sky },
	["@field"] = { fg = c.sky },
	["@type"] = { fg = c.yellow, bold = true },
	["@type.builtin"] = { fg = c.yellow, bold = true },
	["@type.definition"] = { fg = c.yellow, bold = true },
	["@attribute"] = { fg = c.lavender },
	["@attribute.builtin"] = { fg = c.lavender },
	["@tag"] = { fg = c.mauve },
	["@tag.delimiter"] = { fg = c.onSurfaceVariant },
	["@tag.attribute"] = { fg = c.sky },
	["@string"] = { fg = c.green },
	["@string.documentation"] = { fg = c.green },
	["@string.escape"] = { fg = c.pink },
	["@string.regexp"] = { fg = c.peach },
	["@string.special"] = { fg = c.teal },
	["@character"] = { fg = c.green },
	["@character.special"] = { fg = c.pink },
	["@number"] = { fg = c.peach },
	["@number.float"] = { fg = c.peach },
	["@boolean"] = { fg = c.red },
	["@punctuation.delimiter"] = { fg = c.onSurfaceVariant },
	["@punctuation.bracket"] = { fg = c.onSurfaceVariant },
	["@punctuation.special"] = { fg = c.pink },
	["@comment"] = { fg = comment_fg, italic = true },
	["@comment.documentation"] = { fg = comment_fg, italic = true },
	["@comment.error"] = { fg = c.background, bg = sem.red },
	["@comment.warning"] = { fg = c.background, bg = sem.yellow },
	["@comment.todo"] = { fg = c.background, bg = sem.yellow },
	["@comment.note"] = { fg = c.background, bg = sem.blue },
	["@markup.heading"] = { fg = c.mauve, bold = true },
	["@markup.strong"] = { fg = c.peach, bold = true },
	["@markup.italic"] = { fg = c.mauve, italic = true },
	["@markup.strikethrough"] = { fg = c.outline, strikethrough = true },
	["@markup.underline"] = { underline = true },
	["@markup.link"] = { fg = c.sky },
	["@markup.link.url"] = { fg = c.blue, underline = true },
	["@markup.link.label"] = { fg = c.lavender },
	["@markup.raw"] = { fg = c.green },
	["@markup.raw.block"] = { fg = c.green },
	["@markup.list"] = { fg = c.mauve },
	["@markup.list.checked"] = { fg = c.green },
	["@markup.list.unchecked"] = { fg = c.yellow },
	["@markup.quote"] = { fg = comment_fg, italic = true },
	["@diff.plus"] = { fg = sem.green },
	["@diff.minus"] = { fg = sem.red },
	["@diff.delta"] = { fg = sem.yellow },
	["@lsp.type.class"] = { link = "@type" },
	["@lsp.type.struct"] = { link = "@type" },
	["@lsp.type.enum"] = { link = "@type" },
	["@lsp.type.interface"] = { link = "@type" },
	["@lsp.type.typeParameter"] = { link = "@type" },
	["@lsp.type.parameter"] = { link = "@variable.parameter" },
	["@lsp.type.property"] = { link = "@property" },
	["@lsp.type.variable"] = { link = "@variable" },
	["@lsp.type.member"] = { link = "@variable.member" },
	["@lsp.type.function"] = { link = "@function" },
	["@lsp.type.method"] = { link = "@function.method" },
	["@lsp.type.decorator"] = { link = "@attribute" },
	["@lsp.type.namespace"] = { link = "@namespace" },
	["@lsp.type.module"] = { link = "@module" },

	-- Telescope ------------------------------------------------------------
	TelescopeNormal = { fg = c.onSurface, bg = c.surfaceContainer },
	TelescopeBorder = { fg = c.outline, bg = c.surfaceContainer },
	TelescopeTitle = { fg = c.primary, bg = c.surfaceContainer, bold = true },
	TelescopePromptNormal = { fg = c.onSurface, bg = c.surfaceContainerLow },
	TelescopePromptBorder = { fg = c.primary, bg = c.surfaceContainerLow },
	TelescopePromptTitle = { fg = c.onPrimary, bg = c.primary, bold = true },
	TelescopePromptPrefix = { fg = c.primary, bg = c.surfaceContainerLow },
	TelescopePromptCounter = { fg = c.outline, bg = c.surfaceContainerLow },
	TelescopeResultsNormal = { fg = c.onSurface, bg = c.surfaceContainer },
	TelescopeResultsBorder = { fg = c.outline, bg = c.surfaceContainer },
	TelescopeResultsTitle = { fg = c.primary, bg = c.surfaceContainer },
	TelescopePreviewNormal = { fg = c.onSurface, bg = c.surfaceContainer },
	TelescopePreviewBorder = { fg = c.outline, bg = c.surfaceContainer },
	TelescopePreviewTitle = { fg = c.onPrimaryContainer, bg = c.primaryContainer, bold = true },
	TelescopeSelection = { fg = c.onPrimaryContainer, bg = c.primaryContainer },
	TelescopeSelectionCaret = { fg = c.primary, bg = c.primaryContainer },
	TelescopeMultiSelection = { fg = c.mauve, bg = c.surfaceContainerHigh },
	TelescopeMatching = { fg = c.primary, bold = true },

	-- Neo-tree -------------------------------------------------------------
	NeoTreeNormal = { fg = c.onSurface, bg = c.background },
	NeoTreeNormalNC = { fg = c.onSurface, bg = c.background },
	NeoTreeEndOfBuffer = { fg = c.surfaceContainerHigh, bg = c.background },
	NeoTreeWinSeparator = { fg = c.outlineVariant, bg = c.background },
	NeoTreeCursorLine = { bg = c.surfaceContainerLow },
	NeoTreeRootFolder = { fg = c.primary, bold = true },
	NeoTreeDirectoryName = { fg = c.blue },
	NeoTreeDirectoryIcon = { fg = c.blue },
	NeoTreeFileName = { fg = c.onSurface },
	NeoTreeFileIcon = { fg = c.onSurfaceVariant },
	NeoTreeOpenedFile = { fg = c.primary },
	NeoTreeIndentMarker = { fg = c.outlineVariant },
	NeoTreeExpander = { fg = c.outline },
	NeoTreeSpecialFile = { fg = c.pink, underline = true },
	NeoTreeSymlink = { fg = c.teal },
	NeoTreeGitAdded = { fg = sem.green },
	NeoTreeGitModified = { fg = sem.yellow },
	NeoTreeGitDeleted = { fg = sem.red },
	NeoTreeGitRenamed = { fg = c.mauve },
	NeoTreeGitUntracked = { fg = c.overlay2 },
	NeoTreeGitIgnored = { fg = c.outline },
	NeoTreeMessage = { fg = c.onSurfaceVariant, bg = c.surfaceContainer },

	-- which-key ------------------------------------------------------------
	WhichKey = { fg = c.primary },
	WhichKeyGroup = { fg = c.blue },
	WhichKeyDesc = { fg = c.onSurface },
	WhichKeySeparator = { fg = c.outline },
	WhichKeyFloat = { bg = c.surfaceContainer },
	WhichKeyBorder = { fg = c.outline, bg = c.surfaceContainer },
	WhichKeyValue = { fg = c.onSurfaceVariant },

	-- gitsigns / file explorers / misc -------------------------------------
	NvimTreeNormal = { fg = c.onSurface, bg = c.background },
	NvimTreeNormalNC = { fg = c.onSurface, bg = c.background },
	NvimTreeWinSeparator = { fg = c.outlineVariant, bg = c.background },
	NvimTreeCursorLine = { bg = c.surfaceContainerLow },
	NvimTreeRootFolder = { fg = c.primary, bold = true },
	NvimTreeFolderName = { fg = c.blue },
	NvimTreeFolderIcon = { fg = c.blue },
	NvimTreeOpenedFolderName = { fg = c.blue, bold = true },
	NvimTreeEmptyFolderName = { fg = c.outline },
	NvimTreeOpenedFile = { fg = c.primary },
	NvimTreeSpecialFile = { fg = c.pink, underline = true },
	NvimTreeSymlink = { fg = c.teal },
	NvimTreeIndentMarker = { fg = c.outlineVariant },
	NvimTreeEndOfBuffer = { fg = c.surfaceContainerHigh },
	NvimTreeGitDirty = { fg = sem.yellow },
	NvimTreeGitStaged = { fg = sem.green },
	NvimTreeGitDeleted = { fg = sem.red },
	NvimTreeGitRenamed = { fg = c.mauve },
	NvimTreeGitNew = { fg = sem.green },
}

for name, spec in pairs(groups) do
	vim.api.nvim_set_hl(0, name, spec)
end

palette_module.mark_loaded()
palette_module.watch()
