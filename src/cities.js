import GWeather from "gi://GWeather?version=4.0";

export function loadCities() {
  const cities = [];

  const walkLinkedList = (location, region) => {
    let child = null;

    while ((child = location.next_child(child)) !== null) {
      const level = child.get_level();
      const childRegion =
        level === GWeather.LocationLevel.ADM1 ? child.get_name() : region;

      if (level === GWeather.LocationLevel.CITY && child.has_coords()) {
        const [latitude, longitude] = child.get_coords();

        cities.push({
          label: [child.get_name(), childRegion, child.get_country_name()]
            .filter(Boolean)
            .join(", "),
          latitude: latitude.toFixed(4),
          longitude: longitude.toFixed(4),
        });
      }
      walkLinkedList(child, childRegion);
    }
  };

  walkLinkedList(GWeather.Location.get_world(), null);
  return cities.sort((a, b) => a.label.localeCompare(b.label));
}
