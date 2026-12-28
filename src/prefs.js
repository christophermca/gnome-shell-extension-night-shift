import Gio from "gi://Gio";
import Gtk from "gi://Gtk";
import Adw from "gi://Adw";

import {
  ExtensionPreferences,
  gettext,
} from "resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js";
import { loadCities } from "./cities.js";

const STATIC_LATITUDE = "static-latitude";
const STATIC_LONGITUDE = "static-longitude";
const SELECTED_CITY = "city";

export function cityRow(settings, gettext) {
  const cities = loadCities();
  const row = new Adw.ComboRow({
    title: gettext("City"),
    subtitle: gettext("Select a city"),
    model: Gtk.StringList.new(cities.map((city) => city.label)),
    enable_search: true,
    expression: Gtk.PropertyExpression.new(Gtk.StringObject, null, "string"),
  });

  if ("search_match_mode" in row)
    row.search_match_mode = Gtk.StringFilterMatchMode.SUBSTRING;
  // let syncing = false;
  const showSavedCity = () => {
    const latitude = settings.get_string(STATIC_LATITUDE);
    const longitude = settings.get_string(STATIC_LONGITUDE);
    const index = cities.findIndex(
      (city) => city.latitude === latitude && city.longitude === longitude,
    );
    // syncing = true;
    row.set_selected(index + 1);
    // syncing = false;
  };

  row.connect("notify::selected", () => {
    // if (syncing) return;
    const city = cities[row.get_selected() - 1];
    if (!city) return;
    // syncing = true;
    settings.set_string(SELECTED_CITY, city.label);
    settings.set_string(STATIC_LATITUDE, city.latitude);
    settings.set_string(STATIC_LONGITUDE, city.longitude);
    // syncing = false;
  });

  const handlers = [
    settings.connect("changed::static-latitude", () => showSavedCity()),
    settings.connect("changed::static-longitude", () => showSavedCity()),
  ];
  row.connect("destroy", () =>
    handlers.forEach((id) => settings.disconnect(id)),
  );

  showSavedCity();
  return row;
}

export default class NightShiftPreferences extends ExtensionPreferences {
  fillPreferencesWindow(window) {
    window._settings = this.getSettings();
    window.set_default_size(710, 660);
    window.title = gettext("Night Shift") + " " + this.metadata["version-name"];
    const staticLocationDescription = gettext(
      "Set the location 'Night Shift' will use to determine sunset/sunrise. Note: This will not affect the computer's clock",
    );

    // Create GUI
    const page = new Adw.PreferencesPage({
      title: gettext("General"),
      icon_name: "dialog-information-symbolic",
    });

    // GROUPS
    const general = new Adw.PreferencesGroup({
      title: gettext("Preferences"),
      description: gettext("Configure the extension"),
      separate_rows: true,
    });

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
      const [, label, description] = timeFormats[listItem.get_position()];
      const box = listItem.get_child();
      box.get_first_child().set_label(label);
      box.get_last_child().set_label(description);
    });

    displayTimeFormat.set_list_factory(listFactory);

    const locationSettings = new Adw.PreferencesGroup({
      title: gettext("Location Settings"),
      description: gettext(
        "Configure how 'Night Shift' determines user's location.",
      ),
    });

    const locationSettingsSubgroup = new Adw.PreferencesGroup({
      title: gettext("Static Location"),
      description: staticLocationDescription,
      margin_top: 12,
    });

    //ROWS
    const showIndicator = new Adw.SwitchRow({
      title: gettext("Show indicator"),
      subtitle: gettext("Whether to show the panel indicator"),
    });

    const useGeoclue = new Adw.SwitchRow({
      title: gettext("Automatic location detection"),
      subtitle: gettext(
        "Requires Internet access AND Location Services to be enabled ( Settings > Privacy and Security > Location )",
      ),
    });

    const city = cityRow(window._settings, gettext);
    const latitude = coordinateRow(gettext("Latitude"), STATIC_LATITUDE, 90);

    const longitude = coordinateRow(
      gettext("Longitude"),
      STATIC_LONGITUDE,
      180,
    );

    general.add(showIndicator);
    general.add(displayTimeFormat);

    locationSettings.add(useGeoclue);
    locationSettings.add(locationSettingsSubgroup);

    locationSettingsSubgroup.add(city);
    // locationSettingsSubgroup.add(latitude);
    // locationSettingsSubgroup.add(longitude);

    // Create page
    window.add(page);
    page.add(general);
    page.add(locationSettings);

    // Bind to events
    window._settings.bind(
      "show-indicator",
      showIndicator,
      "active",
      Gio.SettingsBindFlags.DEFAULT,
    );

    window._settings.bind(
      "use-geoclue",
      useGeoclue,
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

    useGeoclue.connect("notify::active", (row) => {
      const switchRowIsDisabled = !row.get_active();
      locationSettingsSubgroup.set_sensitive(switchRowIsDisabled);
    });

    const useGeoclueDisabled = !useGeoclue.get_active();
    locationSettingsSubgroup.set_sensitive(useGeoclueDisabled);

    function coordinateRow(title, key, limit) {
      const row = new Adw.EntryRow({
        title: title,
        input_purpose: Gtk.InputPurpose.NUMBER,
        editable: false,
      });

      window._settings.bind(key, row, "text", Gio.SettingsBindFlags.GET);

      return row;
    }
  }
}
