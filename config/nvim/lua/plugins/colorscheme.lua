return {
	-- colorscheme : catppuccin
	{
		"catppuccin/nvim",
		lazy = false,
		priority = 1000,
		config = function()
			-- vim.cmd.colorscheme("catppuccin-mocha")
		end,
	},

	-- colorscheme : horizon
	{
		"akinsho/horizon.nvim",
		version = "*",
		priority = 1000,
		config = function()
			-- vim.cmd.colorscheme("horizon")
		end,
	},
	-- colorscheme : sonokai
	{
		"sainnhe/sonokai",
		lazy = false,
		priority = 1000,
		config = function()
			-- Optionally configure and load the colorscheme
			-- directly inside the plugin declaration.
			vim.g.sonokai_style = "espresso"
			vim.g.sonokai_better_performance = 1
			vim.g.sonokai_enable_italic = true
			-- vim.cmd.colorscheme("sonokai")
		end,
	},
	-- colorscheme : gruvbox
	{
		"ellisonleao/gruvbox.nvim",
		priority = 1000,
		config = function()
			--	vim.cmd.colorscheme("gruvbox")
		end,
	},

	-- colorscheme : nightfly
	{
		"bluz71/vim-nightfly-guicolors",
		priority = 1000, -- make sure to load this before all the other start plugins
		config = function()
			-- vim.cmd.colorscheme("nightfly")
		end,
	},

	-- colorscheme : onedark
	{
		"olimorris/onedarkpro.nvim",
		priority = 1000, -- Ensure it loads first
		config = function()
			-- vim.cmd.colorscheme("onedark_dark")
		end,
	},

	-- colorscheme : synthwave84
	{
		"lunarvim/synthwave84.nvim",
		priority = 1000,
		config = function()
			-- vim.cmd.colorscheme("synthwave84")
		end,
	},
	-- colorscheme : Kanagawa
	{
		"rebelot/kanagawa.nvim",
		config = function()
			--vim.cmd.colorscheme("kanagawa-dragon")
		end,
	},
	-- colorscheme : Tokyo Night
	{
		"folke/tokyonight.nvim",
		priority = 1000,
		config = function()
			-- vim.cmd.colorscheme("tokyonight-night")
		end,
	},
	-- colorscheme : Rose Pine
	{
		"rose-pine/neovim",
		name = "rose-pine",
		priority = 1000,
		config = function()
			-- vim.cmd.colorscheme("rose-pine-moon")
		end,
	},
	-- colorscheme : Everforest
	{
		"neanias/everforest-nvim",
		priority = 1000,
		config = function()
			-- vim.cmd.colorscheme("everforest")
		end,
	},
	-- colorscheme : Dracula
	{
		"Mofiqul/dracula.nvim",
		priority = 1000,
		config = function()
			-- vim.cmd.colorscheme("dracula")
		end,
	},
	-- colorscheme : Nordic
	{
		"AlexvZyl/nordic.nvim",
		priority = 1000,
		config = function()
			-- vim.cmd.colorscheme("nordic")
		end,
	},
	-- colorscheme : Cyberdream
	{
		"scottmckendry/cyberdream.nvim",
		priority = 1000,
		config = function()
			-- vim.cmd.colorscheme("cyberdream")
		end,
	},
	-- colorscheme : Solarized Osaka
	{
		"craftzdog/solarized-osaka.nvim",
		priority = 1000,
		config = function()
			-- vim.cmd.colorscheme("solarized-osaka")
		end,
	},
	-- colorscheme : Nightfox
	{
		"EdenEast/nightfox.nvim",
		priority = 1000,
		config = function()
			-- vim.cmd.colorscheme("carbonfox")
		end,
	},
	-- colorscheme : Moonfly
	{
		"bluz71/vim-moonfly-colors",
		priority = 1000,
		config = function()
			-- vim.cmd.colorscheme("moonfly")
		end,
	},

	-- colorscheme : Melange
	{
		"savq/melange-nvim",
		priority = 1000,
		config = function()
			-- vim.cmd.colorscheme("melange")
		end,
	},
	-- colorscheme : GitHub
	{
		"projekt0n/github-nvim-theme",
		priority = 1000,
		config = function()
			-- vim.cmd.colorscheme("github_dark_dimmed") -- also github_dark, github_light
		end,
	},
	-- colorscheme : Gruvbox Material
	{
		"sainnhe/gruvbox-material",
		priority = 1000,
		config = function()
			vim.g.gruvbox_material_background = "medium"
			vim.g.gruvbox_material_better_performance = 1
			-- vim.cmd.colorscheme("gruvbox-material")
		end,
	},
	-- colorscheme : Edge
	{
		"sainnhe/edge",
		priority = 1000,
		config = function()
			vim.g.edge_style = "default" -- also aura, neon
			vim.g.edge_better_performance = 1
			-- vim.cmd.colorscheme("edge")
		end,
	},
	-- colorscheme : Monokai Pro
	{
		"loctvl842/monokai-pro.nvim",
		priority = 1000,
		config = function()
			-- vim.cmd.colorscheme("monokai-pro")
		end,
	},
	-- colorscheme : Poimandres
	{
		"olivercederborg/poimandres.nvim",
		priority = 1000,
		config = function()
			-- vim.cmd.colorscheme("poimandres")
		end,
	},
	-- colorscheme : VSCode
	{
		"Mofiqul/vscode.nvim",
		priority = 1000,
		config = function()
			-- vim.cmd.colorscheme("vscode")
		end,
	},
	-- colorscheme : One Monokai
	{
		"cpea2506/one_monokai.nvim",
		priority = 1000,
		config = function()
			-- vim.cmd.colorscheme("one_monokai")
		end,
	},
	-- colorscheme : Bamboo
	{
		"ribru17/bamboo.nvim",
		priority = 1000,
		config = function()
			require("bamboo").setup({})
			-- vim.cmd.colorscheme("bamboo")
		end,
	},
	-- colorscheme : Tokyodark
	{
		"tiagovla/tokyodark.nvim",
		priority = 1000,
		config = function()
			-- vim.cmd.colorscheme("tokyodark")
		end,
	},
	-- colorscheme : Doom One
	{
		"NTBBloodbath/doom-one.nvim",
		priority = 1000,
		config = function()
			-- vim.cmd.colorscheme("doom-one")
		end,
	},
	-- colorscheme : OneNord
	{
		"rmehri01/onenord.nvim",
		priority = 1000,
		config = function()
			-- vim.cmd.colorscheme("onenord")
		end,
	},
	-- colorscheme : Lackluster
	{
		"slugbyte/lackluster.nvim",
		priority = 1000,
		config = function()
			-- vim.cmd.colorscheme("lackluster")
		end,
	},
	-- colorscheme : Vague
	{
		"vague2k/vague.nvim",
		priority = 1000,
		config = function()
			-- vim.cmd.colorscheme("vague")
		end,
	},
}
