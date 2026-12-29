-- Compatibility shims for APIs removed in newer Neovim releases.
-- `vim.tbl_islist` was removed in Neovim 0.13; several plugins still call it.
if vim.tbl_islist == nil and type(vim.islist) == "function" then
	vim.tbl_islist = vim.islist
end
