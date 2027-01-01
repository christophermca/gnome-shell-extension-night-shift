import Gtk from "gi://Gtk";
import Adw from "gi://Adw";

import { gettext } from "resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js";

import { installedVersion } from "../statusLine.js";

// A dimmed [icon] text line under the cards: is gnome-night-shift installed?
export function statusGroup() {
  const icon = new Gtk.Image({
    icon_name: "content-loading-symbolic",
    valign: Gtk.Align.START, // level with the first line if the text wraps
  });

  const label = new Gtk.Label({
    label: gettext("Checking gnome-night-shift…"),
    css_classes: ["caption"],
    wrap: true,
    xalign: 0,
    selectable: true, // so an error message can be copied
  });

  const line = new Gtk.Box({
    spacing: 6,
    halign: Gtk.Align.START,
    css_classes: ["dim-label"], // dims the icon and the text together
  });
  line.append(icon);
  line.append(label);

  const showStatus = (iconName, text) => {
    icon.icon_name = iconName;
    label.label = text;
  };

  // String.format only exists inside GNOME Shell, so use replace("%s", …)
  installedVersion()
    .then((version) =>
      version
        ? showStatus(
            "emblem-ok-symbolic",
            gettext("gnome-night-shift %s").replace("%s", version),
          )
        : showStatus(
            "dialog-warning-symbolic",
            gettext("gnome-night-shift is not installed"),
          ),
    )
    .catch((error) =>
      showStatus(
        "dialog-error-symbolic",
        gettext("gnome-night-shift doesn't run: %s").replace(
          "%s",
          error.message,
        ),
      ),
    );

  const status = new Adw.PreferencesGroup();
  status.add(line);
  return status;
}
