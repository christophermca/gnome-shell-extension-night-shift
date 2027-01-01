import Gio from "gi://Gio";
import GLib from "gi://GLib";
import Gtk from "gi://Gtk";
import Adw from "gi://Adw";

import { gettext } from "resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js";
import { loadCities } from "../cities.js";

const STATIC_LATITUDE = "static-latitude";
const STATIC_LONGITUDE = "static-longitude";
const SELECTED_CITY = "city";

export function locationGroup(settings) {
  const locationSettings = new Adw.PreferencesGroup({
    title: gettext("Location Settings"),
    description: gettext(
      "Where sunrise and sunset are calculated for. It doesn't change " +
        "the computer's clock.",
    ),
  });

  const useGeoclue = new Adw.SwitchRow({
    title: gettext("Automatic location"),
  });
  useGeoclue.set_subtitle(
    GLib.markup_escape_text(
      gettext(
        "Needs Location Services enabled (Settings › Privacy & Security › Location)",
      ),
      -1,
    ),
  );
  settings.bind(
    "use-geoclue",
    useGeoclue,
    "active",
    Gio.SettingsBindFlags.DEFAULT,
  );

  const city = cityRow(settings);
  const coordinates = coordinatesRow(settings);

  for (const row of [city, coordinates])
    settings.bind(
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

function cityRow(settings) {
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
}
