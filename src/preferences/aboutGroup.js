import Gtk from "gi://Gtk";
import Gdk from "gi://Gdk";
import Adw from "gi://Adw";
import { gettext } from "resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js";

export function aboutGroup(extension) {
  const about = new Adw.PreferencesGroup({
    vexpand: true,
    valign: Gtk.Align.END,
  });
  about.add(aboutLine(extension));
  return about;
}

function aboutLine(extension) {
  const iconTheme = Gtk.IconTheme.get_for_display(Gdk.Display.get_default());
  const iconsPath = extension.dir.get_child("icons").get_path();

  if (!iconTheme.get_search_path().includes(iconsPath))
    iconTheme.add_search_path(iconsPath);

  const line = new Gtk.Box({
    spacing: 6,
    halign: Gtk.Align.CENTER,
  });
  line.append(new Gtk.Image({ icon_name: "night-shift-ringed-symbolic" }));
  line.append(
    new Gtk.Label({
      label: `${gettext("Night Shift")} ${extension.metadata["version-name"]}`,
      css_classes: ["caption", "dim-label"], // only the text is dimmed
    }),
  );
  return line;
}
