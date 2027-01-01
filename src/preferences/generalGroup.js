import Gio from "gi://Gio";
import Gtk from "gi://Gtk";
import Adw from "gi://Adw";

import { gettext } from "resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js";

export function generalGroup(settings) {
  const general = new Adw.PreferencesGroup({
    title: gettext("General"),
  });
  const showIndicator = new Adw.SwitchRow({
    title: gettext("Show indicator"),
    subtitle: gettext("Display Night Shift icon in top bar"),
  });
  settings.bind(
    "show-indicator",
    showIndicator,
    "active",
    Gio.SettingsBindFlags.DEFAULT,
  );

  // General ROWS
  general.add(showIndicator);
  general.add(timeFormatRow(settings));
  return general;
}

/*
 * Time format
 *
 * Sets how sunrise and sunset are shown in the indicator menu. Each
 * entry is [setting value, label]; keeping them together means the
 * order of the values and the labels can't drift apart.
 */
function timeFormats() {
  return [
    [
      "system",
      gettext("System"),
      gettext("Uses GNOME's time format (Settings › System › Date & Time)"),
    ],
    ["h12", gettext("12-hour"), gettext("6:51 PM · midnight is 12:00 AM")],
    ["h23", gettext("24-hour"), gettext("18:51 · midnight is 00:00")],
    [
      "h11",
      gettext("12-hour, midnight as 0:00 AM"),
      gettext("6:51 PM · midnight is 0:00 AM"),
    ],
    [
      "h24",
      gettext("24-hour, midnight as 24:00"),
      gettext("18:51 · midnight is 24:00"),
    ],
  ];
}
function timeFormatRow(settings) {
  const formats = timeFormats();
  const choices = formats.map(([value]) => value);

  const row = new Adw.ComboRow({
    title: gettext("Time format"),
    model: Gtk.StringList.new(formats.map(([, label]) => label)),
  });

  const listFactory = new Gtk.SignalListItemFactory();
  listFactory.connect("setup", (_factory, listItem) => {
    const box = new Gtk.Box({ orientation: Gtk.Orientation.VERTICAL });
    box.append(new Gtk.Label({ xalign: 0 }));
    box.append(
      new Gtk.Label({ xalign: 0, css_classes: ["dim-label", "caption"] }),
    );
    listItem.set_child(box);
  });

  listFactory.connect("bind", (_factory, listItem) => {
    const [, label, description] = formats[listItem.get_position()];
    const box = listItem.get_child();
    box.get_first_child().set_label(label);
    box.get_last_child().set_label(description);
  });

  row.set_list_factory(listFactory);
  const showDescription = () => {
    const entry = formats[row.get_selected()];
    if (entry) row.set_subtitle(entry[2]);
  };
  const initialIndex = choices.indexOf(settings.get_string("time-format"));

  if (initialIndex !== -1) {
    row.set_selected(initialIndex);
  }
  showDescription();

  // Dynamic timeFormat Description

  row.connect("notify::selected", () => {
    const selectedIndex = row.get_selected();
    if (selectedIndex < choices.length) {
      settings.set_string("time-format", choices[selectedIndex]);
    }
    showDescription();
  });
  return row;
}
