import Gio from "gi://Gio";
import GLib from "gi://GLib";
import Gtk from "gi://Gtk";
import Adw from "gi://Adw";
import { installedVersion } from "./statusLine.js";

import {
  ExtensionPreferences,
  gettext,
} from "resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js";
import { loadCities } from "./cities.js";

const STATIC_LATITUDE = "static-latitude";
const STATIC_LONGITUDE = "static-longitude";
const SELECTED_CITY = "city";

function cityRow(settings, gettext) {
  const cities = loadCities();
  const row = new Adw.ComboRow({
    title: gettext("City"),
    subtitle: gettext("Select a city"),
    model: Gtk.StringList.new(cities.map((city) => city.label)),
    css_classes: ["property"],
    use_subtitle: true,
    enable_search: true,
    expression: Gtk.PropertyExpression.new(Gtk.StringObject, null, "string"),
  });

  if ("search_match_mode" in row)
    row.search_match_mode = Gtk.StringFilterMatchMode.SUBSTRING;
  let syncing = false;
  const showSavedCity = () => {
    const latitude = settings.get_string(STATIC_LATITUDE);
    const longitude = settings.get_string(STATIC_LONGITUDE);
    const index = cities.findIndex(
      (city) => city.latitude === latitude && city.longitude === longitude,
    );
    syncing = true;
    row.set_selected(index === -1 ? Gtk.INVALID_LIST_POSITION : index);
    syncing = false;
  };

  row.connect("notify::selected", () => {
    if (syncing) return;
    const city = cities[row.get_selected()];
    if (!city) return;
    syncing = true;
    settings.set_string(SELECTED_CITY, city.label);
    settings.set_string(STATIC_LATITUDE, city.latitude);
    settings.set_string(STATIC_LONGITUDE, city.longitude);
    syncing = false;
  });

  const handlers = [
    settings.connect(
      `changed::${STATIC_LATITUDE}`,
      () => !syncing && showSavedCity(),
    ),
    settings.connect(
      `changed::${STATIC_LONGITUDE}`,
      () => !syncing && showSavedCity(),
    ),
  ];
  row.connect("destroy", () =>
    handlers.forEach((id) => settings.disconnect(id)),
  );

  showSavedCity();
  return row;
}

function coordinatesRow(settings) {
  const row = new Adw.ActionRow({
    title: gettext("Coordinates"),
    css_classes: ["property"],
    subtitle_selectable: true,
  });

  const show = () => {
    const latitude = settings.get_string(STATIC_LATITUDE);
    const longitude = settings.get_string(STATIC_LONGITUDE);
    row.set_subtitle(
      latitude && longitude ? `${latitude}, ${longitude}` : gettext("Not set"),
    );
  };

  const handlers = [
    settings.connect(`changed::${STATIC_LATITUDE}`, show),
    settings.connect(`changed::${STATIC_LONGITUDE}`, show),
  ];

  row.connect("destroy", () =>
    handlers.forEach((id) => settings.disconnect(id)),
  );

  show();
  return row;

  return row;
}

export default class NightShiftPreferences extends ExtensionPreferences {
  fillPreferencesWindow(window) {
    window._settings = this.getSettings();
    window.set_default_size(710, 660);
    window.title = `${gettext("Night Shift")} Preferences ${this.metadata["version-name"]}`;

    // Create GUI
    const page = new Adw.PreferencesPage({
      title: gettext("General"),
      icon_name: "dialog-information-symbolic",
    });

    // GROUPS
    const general = new Adw.PreferencesGroup({
      title: gettext("General"),
    });

    function statusRow() {
      const icon = new Gtk.Image({
        icon_name: "content-loading-symbolic",
        valign: Gtk.Align.START, // level with the first line if the test wraps
      });

      const label = new Gtk.Label({
        label: gettext("Checking gnome-night-shift..."),
        css_classes: ["caption"],
        wrap: true,
        xalign: 0,
        selectable: true,
      });

      const line = new Gtk.Box({
        spacing: 6,
        halign: Gtk.Align.START,
        css_classes: ["dim-label"],
      });

      const buildStatusLine = (iconName, text) => {
        icon.icon_name = iconName;
        label.label = text;
      };

      line.append(icon);
      line.append(label);

      installedVersion()
        .then((version) =>
          version
            ? buildStatusLine(
                "emblem-ok-symbolic",
                gettext("gnome-night-shift %s").replace("%s", version),
              )
            : buildStatusLine(
                "dialog-warning-symbolic",
                gettext("gnome-night-shift is not installed"),
              ),
        )
        .catch((error) =>
          buildStatusLine(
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

    /*
     * Time format
     *
     * Sets how sunrise and sunset are shown in the indicator menu. Each
     * entry is [setting value, label]; keeping them together means the
     * order of the values and the labels can't drift apart.
     */
    const timeFormats = [
      [
        "system",
        gettext("System"),
        gettext("Uses GNOME's Time Format (Settings › System › Date & Time)"),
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
    const choices = timeFormats.map(([value]) => value);
    const timeFormatLabels = Gtk.StringList.new(
      timeFormats.map(([, label]) => label),
    );

    const displayTimeFormat = new Adw.ComboRow({
      title: gettext("Time format"),
      subtitle: gettext("Choose how time is displayed"),
      model: timeFormatLabels,
    });

    // How each choice is drawn in the dropdown: the label, a dimmed
    // description underneath, and the description again as a tooltip.
    const timeFormatList = new Gtk.SignalListItemFactory();
    timeFormatList.connect("setup", (_factory, listItem) => {
      const box = new Gtk.Box({ orientation: Gtk.Orientation.VERTICAL });
      box.append(new Gtk.Label({ xalign: 0 }));
      box.append(
        new Gtk.Label({ xalign: 0, css_classes: ["dim-label", "caption"] }),
      );
      listItem.set_child(box);
    });

    timeFormatList.connect("bind", (_factory, listItem) => {
      const [, label, description] = timeFormats[listItem.get_position()];
      const box = listItem.get_child();
      box.get_first_child().set_label(label);
      box.get_last_child().set_label(description);
    });

    displayTimeFormat.set_list_factory(timeFormatList);

    function locationGroup(settings) {
      const locationSettings = new Adw.PreferencesGroup({
        title: gettext("Location Settings"),
        description: gettext(
          "Where sunrise and sunset are calculated for. It doesn't change " +
            "the computer's clock.",
        ),
      });

      const city = cityRow(settings, gettext);
      const coordinates = coordinatesRow(settings);

      const useGeoclue = new Adw.SwitchRow({
        title: gettext("Automatic location"),
      });
      useGeoclue.set_subtitle(
        GLib.markup_escape_text(
          gettext(
            "Needs Location Services on (Settings › Privacy & Security › Location)",
          ),
          -1,
        ),
      );
      window._settings.bind(
        "use-geoclue",
        useGeoclue,
        "active",
        Gio.SettingsBindFlags.DEFAULT,
      );

      for (const row of [city, coordinates])
        window._settings.bind(
          "use-geoclue",
          row,
          "sensitive",
          Gio.SettingsBindFlags.GET | Gio.SettingsBindFlags.INVERT_BOOLEAN,
        );

      locationSettings.add(useGeoclue);
      locationSettings.add(city);
      locationSettings.add(coordinates);

      return locationSettings;
    }

    //General ROWS
    const showIndicator = new Adw.SwitchRow({
      title: gettext("Show indicator"),
      subtitle: gettext("Whether to show the panel indicator"),
    });

    general.add(showIndicator);
    general.add(displayTimeFormat);

    page.add(general);
    page.add(locationGroup(window._settings));
    page.add(statusRow());

    // Create page
    window.add(page);

    // Bind to events
    window._settings.bind(
      "show-indicator",
      showIndicator,
      "active",
      Gio.SettingsBindFlags.DEFAULT,
    );

    // set the initial UI state from Gsettings
    const selectedTimeFormat = window._settings.get_string("time-format");
    const initialIndex = choices.indexOf(selectedTimeFormat);

    if (initialIndex !== -1) {
      displayTimeFormat.set_selected(initialIndex);
    }

    // Dynamic timeFormat Description
    const showDescription = () => {
      const entry = timeFormats[displayTimeFormat.get_selected()];
      if (entry) displayTimeFormat.set_subtitle(entry[2]);
    };

    showDescription();
    displayTimeFormat.connect("notify::selected", showDescription);

    displayTimeFormat.connect("notify::selected", () => {
      const selectedIndex = displayTimeFormat.get_selected();
      if (selectedIndex >= 0 && selectedIndex < choices.length) {
        window._settings.set_string("time-format", choices[selectedIndex]);
      }
    });
  }
}
