-- Translate a Hyprland Lua config into a keybind .conf file for hyprKCS.
-- Upstream hyprKCS does not support Lua configs yet (kosa12/hyprKCS#77).

local config_path, output_path = arg[1], arg[2]
if not config_path or not output_path then
    io.stderr:write("Usage: lua hyprkcs-lua-config.lua CONFIG OUT\n")
    os.exit(2)
end

local config_dir = config_path:match("^(.*)/[^/]+$") or "."
package.path = config_dir .. "/?.lua;" .. config_dir .. "/?/init.lua;" .. package.path

local function file_exists(path)
    local handle = io.open(path, "r")
    if handle then
        handle:close()
        return true
    end
    return false
end

-- machine.lua is optional in a fresh checkout; supply sensible defaults.
if not file_exists(config_dir .. "/machine.lua") then
    package.preload["machine"] = function()
        return { mode = "preferred", scale = 1 }
    end
end

local binds = {}

local function stringify_value(value)
    if type(value) == "string" then
        return value
    elseif type(value) == "number" or type(value) == "boolean" then
        return tostring(value)
    elseif type(value) == "table" then
        local keys = {}
        for key in pairs(value) do
            keys[#keys + 1] = tostring(key)
        end
        table.sort(keys)
        local parts = {}
        for _, key in ipairs(keys) do
            parts[#parts + 1] = key .. "=" .. stringify_value(value[key])
        end
        return table.concat(parts, " ")
    end
    return ""
end

local function serialize_args(args)
    local parts = {}
    for i = 1, #args do
        parts[#parts + 1] = stringify_value(args[i])
    end
    return table.concat(parts, " ")
end

local function make_dsp(path)
    return setmetatable({}, {
        __index = function(_, key)
            local next_path = path == "" and key or (path .. "." .. key)
            return make_dsp(next_path)
        end,
        __call = function(_, ...)
            return { name = path, args = { ... } }
        end,
    })
end

local function descriptor_to_conf(dsp)
    local name = dsp.name or ""
    local args = dsp.args or {}
    local first = args[1]
    if name == "exec_cmd" then
        return "exec", tostring(first or "")
    elseif name == "global" then
        return "global", tostring(first or "")
    elseif name == "exit" then
        return "exit", ""
    elseif name == "window.close" then
        return "killactive", ""
    elseif name == "window.float" then
        return "togglefloating", ""
    elseif name == "window.fullscreen" then
        return "fullscreen", first and stringify_value(first) or ""
    elseif name == "window.pseudo" then
        return "pseudo", ""
    elseif name == "window.drag" then
        return "movewindow", ""
    elseif name == "window.resize" then
        return "resizewindow", ""
    elseif name == "window.cycle_next" then
        return "cyclenext", ""
    elseif name == "window.move" then
        if type(first) == "table" and first.workspace ~= nil then
            return "movetoworkspace", tostring(first.workspace)
        elseif type(first) == "table" and first.x ~= nil then
            return "moveactive", tostring(first.x or 0) .. " " .. tostring(first.y or 0)
        end
        return "moveactive", serialize_args(args)
    elseif name == "window.swap" then
        if type(first) == "table" then
            return "swapwindow", tostring(first.direction or "")
        end
        return "swapwindow", serialize_args(args)
    elseif name == "focus" then
        if type(first) == "table" and first.direction ~= nil then
            return "movefocus", tostring(first.direction)
        elseif type(first) == "table" and first.workspace ~= nil then
            return "workspace", tostring(first.workspace)
        end
        return "focus", serialize_args(args)
    elseif name == "layout" then
        return tostring(first or name), ""
    elseif name == "workspace.toggle_special" then
        return "togglespecialworkspace", tostring(first or "")
    end
    local fallback = name:gsub("%.", "_")
    if fallback == "" then
        fallback = "exec"
    end
    return fallback, serialize_args(args)
end

local function split_chord(chord)
    local parts = {}
    for part in tostring(chord):gmatch("[^+]+") do
        local trimmed = part:match("^%s*(.-)%s*$")
        if trimmed ~= "" then
            parts[#parts + 1] = trimmed
        end
    end
    if #parts == 0 then
        return "", tostring(chord)
    end
    if #parts == 1 then
        return "", parts[1]
    end
    local key = table.remove(parts)
    return table.concat(parts, " "), key
end

hl = setmetatable({
    bind = function(mods, dsp, opts)
        opts = opts or {}
        local modstr, key = split_chord(mods)
        local dispatcher, args = descriptor_to_conf(dsp)
        binds[#binds + 1] = {
            mods = modstr,
            key = key,
            dispatcher = dispatcher,
            args = args or "",
            description = tostring(opts.description or ""),
        }
        return { set_enabled = function() end }
    end,
    dsp = make_dsp(""),
}, {
    __index = function()
        return function() return nil end
    end,
})

local chunk, load_error = loadfile(config_path)
if not chunk then
    io.stderr:write("Could not load ", config_path, ": ", tostring(load_error), "\n")
    os.exit(1)
end
local ok, run_error = pcall(chunk)
if not ok then
    io.stderr:write("Could not evaluate ", config_path, ": ", tostring(run_error), "\n")
    os.exit(1)
end

local lines = {
    "# Generated from " .. config_path .. " for hyprKCS.",
    "# Upstream hyprKCS does not parse Hyprland Lua configs yet; edits here do not update Lua configs.",
}
for _, bind in ipairs(binds) do
    local line = string.format("bind = %s, %s, %s", bind.mods, bind.key, bind.dispatcher)
    if bind.args ~= "" then
        line = line .. ", " .. bind.args
    end
    if bind.description ~= "" then
        local description = bind.description:gsub("[\r\n]+", " ")
        line = line .. " # " .. description
    end
    lines[#lines + 1] = line
end

local output, open_error = io.open(output_path, "w")
if not output then
    io.stderr:write("Could not write ", output_path, ": ", tostring(open_error), "\n")
    os.exit(1)
end
output:write(table.concat(lines, "\n"), "\n")
output:close()
