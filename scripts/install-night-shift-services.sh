#!/bin/sh
# Installs gnome-night-shift (and nocturne-shift) with pipx and starts the
# timers. Safe to run again: it upgrades an existing install.
set -eu

EXTENSION_DIR="$HOME/.local/share/gnome-shell/extensions/night-shift@christophermca.github.io"

##
# message() Includes a marker before the message.
# 033[1m == bold; %s = string; 033[0m = reset
##
message() { printf '\033[1m%s\033[0m\n' "$*"; }

if [ ! -d "$EXTENSION_DIR" ]; then
  message "Install the Night Shift extension first:"
  echo "  https://extensions.gnome.org/extension/10653/night-shift/"
  exit 1
fi

# pipx, and PyGObject from the system (it can't be built by pip without headers)
if ! command -v pipx >/dev/null 2>&1 || ! /usr/bin/python3 -c 'import gi' 2>/dev/null; then
  message "Installing pipx and PyGObject (needs your password)..."
  if command -v apt-get >/dev/null 2>&1; then
    sudo apt-get install -y pipx python3-gi
  elif command -v dnf >/dev/null 2>&1; then
    sudo dnf install -y pipx python3-gobject
  elif command -v pacman >/dev/null 2>&1; then
    sudo pacman -S --needed --noconfirm python-pipx python-gobject
  elif command -v zypper >/dev/null 2>&1; then
    sudo zypper install -y python3-pipx python3-gobject
  else
    message "Install pipx and PyGObject with your package manager, then run this again."
    exit 1
  fi
fi

if pipx list --short 2>/dev/null | grep -q '^gnome-night-shift '; then
  message "Upgrading gnome-night-shift..."
  pipx upgrade gnome-night-shift
else
  message "Installing gnome-night-shift..."
  pipx install --python /usr/bin/python3 --system-site-packages gnome-night-shift
fi

# The Python gnome-night-shift was installed with must be able to load PyGObject
venv_python="$(pipx environment --value PIPX_LOCAL_VENVS)/gnome-night-shift/bin/python"

if ! "$venv_python" -c 'import gi' 2>/dev/null; then
  message "gnome-night-shift can't load PyGObject (Python version mismatch)."
  echo "Reinstall it with the system Python:"
  echo "  pipx install --force --python /usr/bin/python3 --system-site-packages gnome-night-shift"
  exit 1
fi

bin_dir=$(pipx environment --value PIPX_BIN_DIR)
message "Starting the timers..."
"$bin_dir/gnome-night-shift" setup

message "Done. Night Shift will switch light and dark at sunrise and sunset."
