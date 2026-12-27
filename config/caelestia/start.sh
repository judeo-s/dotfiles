#!/bin/sh
# The installer writes this machine-local file; it is not shared across hosts.
settings="${XDG_CONFIG_HOME:-$HOME/.config}/caelestia/machine.env"
if [ -r "$settings" ]; then
    . "$settings"
fi
export QT_QPA_PLATFORM=wayland
if [ "${CAELESTIA_VIRGL_WORKAROUND:-0}" = 1 ]; then
    # Mesa 26.3.3's virgl driver breaks Qt Quick rendering (flickering shell,
    # missing wallpaper), so render the shell in software. The dashboard CPU
    # fixes keep this cheap. Kitty still forces software GL via its wrapper.
    export LIBGL_ALWAYS_SOFTWARE=1
    # Even in software mode Qt needs a GL 3.3 context or the panel background
    # shaders fail. Do not enable by default on physical hardware.
    export QSG_RHI_BACKEND=opengl
    export MESA_GL_VERSION_OVERRIDE=3.3
    export MESA_GLSL_VERSION_OVERRIDE=330
fi
exec caelestia shell -d "$@"
