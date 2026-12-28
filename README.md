# <img src="icons-src/night-shift-ringed-5-symbolic.svg" width=32 height=32 /> Night Shift

[![Get it on GNOME Extensions](https://img.shields.io/badge/GNOME_Extensions-Get_it-4A86CF?logo=gnome&logoColor=white)](https://extensions.gnome.org/extension/10653/night-shift/)
[![AI-assisted code](https://img.shields.io/endpoint?url=https://raw.githubusercontent.com/christophermca/gnome-shell-extension-night-shift/badges/ai-assisted.json)](https://github.com/christophermca/gnome-shell-extension-night-shift/actions/workflows/ai-assisted-badge.yml)

Night Shift is a GNOME Shell extension that automatically switches your desktop between **Day** and **Night** modes (Light and Dark themes).
The extension detects whether it is currently day or night at your location and applies the appropriate mode automatically.

![Night Shift switching the GNOME desktop between Day and Night modes](docs/demo.gif)

## Features

- 🌅 Automatically switch between **Day** (Light) and **Night** (Dark) modes
- 📍 Use Static Location
- 🌐 Location-based detection via Geoclue

## Requirements

- GNOME Shell 49+
- Internet connection (**required** used one time to get the times for sunrise/sunset for the provided location)
- gnome-night-shift >= 2.0.0 (2.2.0 recommended) installed in [Post-Install steps](#post-install-steps)

### Optional
- Geoclue 2.0 (included with GNOME), for automatic location detection

## Installation

### Via GNOME Extensions (Recommended)

[gnome-shell-extension Night Shift](https://extensions.gnome.org/extension/10653/night-shift/)

### Manual Installation

1. Download `night-shift@christophermca.github.io.zip` from the
   [latest release](https://github.com/christophermca/gnome-shell-extension-night-shift/releases/latest)
2. Install it:
   ```bash
   gnome-extensions install --force night-shift@christophermca.github.io.zip
   ```
3. Log out and back in (GNOME Shell loads a newly installed extension at login), then
   enable the extension in the Extensions app
4. For automatic location detection, turn on Location in GNOME Settings › Privacy › Location

## Post-Install steps

### Install the companion service (gnome-night-shift)

Night Shift needs a small background service, gnome-night-shift, that
fetches the sunrise and sunset times. Install it and start its timers with:

```sh
curl -fsSL https://raw.githubusercontent.com/christophermca/gnome-shell-extension-night-shift/main/scripts/install-night-shift-services.sh | sh
```

**Note**: The script installs pipx if it's missing (asking for your password),
installs gnome-night-shift with pipx, and runs `gnome-night-shift services setup`.
[Read it first](scripts/install-night-shift-services.sh) if you like.

<details>
<summary>Install by hand instead</summary>

```sh
pipx install gnome-night-shift
gnome-night-shift services setup
```

</details>

### Updating the companion service

Run the install command again, or:

```sh
pipx upgrade gnome-night-shift
```

Installs made with `--system-site-packages` for an older version keep working after
upgrading; that option just isn't needed any more.

### Uninstalling the companion service

Stop and remove the timers, then remove the package:

```sh
gnome-night-shift services teardown
pipx uninstall gnome-night-shift
```

## Usage

Once installed and enabled:

1. The extension detects your location with Geoclue, or uses the static location
   you provide.
2. It monitors sunrise and sunset times

The Extension will automatically switch your Desktop Style (Mode)
1. Your desktop automatically switches to Light mode at `sunrise`
1. Your desktop automatically switches to Dark mode at `sunset`

## Settings

- `Show Indicator` -- Display an indicator in `Status panel`
- `Automatic location detection` -- uses location services to determine location
- `Static Location (manual)` -- uses the user-provided coordinates for location
- `Time format` -- how sunrise and sunset times are shown in the indicator: `System`
  (GNOME's Time Format, in Settings › System › Date & Time), 12-hour (`h12`, or `h11`
  with midnight as 0:00) or 24-hour (`h23`, or `h24` with midnight as 24:00)


## Troubleshooting

- **Times never load ("Loading data...")**: run `gnome-night-shift services run-once`,
  then check `journalctl --user -u get-sunrise-sunset.service -n 20`. If the timers
  aren't listed by `systemctl --user list-timers | grep -i sun`, run
  `gnome-night-shift services setup`
- **Location not detected**: turn on Location in GNOME Settings › Privacy › Location,
  or set a static location in the extension's preferences. The log above says why
  Geoclue gave no location (`Geoclue refused: …`, `can't reach the system bus`, or no
  answer within 30 seconds)
- **API errors**: Verify your internet connection and that
  [api.sunrise-sunset.org](https://sunrise-sunset.org/api) is reachable

## Contributing

Contributions are welcome! Please feel free to submit issues and pull requests.

### Testing a pre-release from TestPyPI

Download only the Night Shift packages from TestPyPI, then install those files, so every
other dependency still comes from PyPI. Don't add TestPyPI as an index (`--index-url`/
`--extra-index-url`): anyone can upload any package name there.
```bash
pipx run pip download --no-deps --only-binary=:all: \
  --index-url https://test.pypi.org/simple/ --dest ~/night-shift-wheels \
  nocturne-shift gnome-night-shift

pipx install \
  --preinstall ~/night-shift-wheels/nocturne_shift-*.whl \
  ~/night-shift-wheels/gnome_night_shift-*.whl
```

## Support

Found a bug or have a feature request? Please open an [issue](https://github.com/christophermca/gnome-shell-extension-night-shift/issues) on GitHub. For security concerns, please contact the maintainer directly.
