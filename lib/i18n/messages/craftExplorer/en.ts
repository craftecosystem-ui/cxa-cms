/**
 * The craft explorer: the page, its filters, the period control and the map-and-list panes.
 *
 * `filters`, `filterBar`, `timeline` and `panes` are the default `strings` of the client components
 * that print them, so those import this file and nothing else. `filterBar` serves every page that
 * uses components/site/FilterBar.tsx, not only this one.
 *
 * A number printed in a sentence is `{n}`, ungrouped, the way these sentences have always printed it;
 * a one/other pair only chooses the wording.
 */
export const en = {
  meta: {
    title: "Craft Explorer",
    description:
      "A living archive of craft traditions: where they are practised, the schools they belong to, " +
      "the materials and techniques they use, and when they were first recorded."
  },
  hero: {
    eyebrow: "Living archive",
    title: "Craft Explorer",
    description:
      "Every craft tradition the Centre has recorded, on a map and in a list. Pick a marker to find its entry; narrow the archive by region, school, material, technique or period.",
    breadcrumb: "Craft Explorer",
    deck: "Every craft the Centre has recorded, on a map and in a list."
  },
  facts: {
    crafts: "Crafts",
    states: "States",
    families: "Families"
  },
  atlas: {
    alt: {
      one: "Map of India with {count} documented craft marked",
      other: "Map of India with {count} documented crafts marked"
    },
    altPlain: "Map of India",
    craft: "Documented craft",
    centre: "The Centre",
    centreName: "IIT Kharagpur",
    group: "{place} · {count}",
    pinGroup: "{place}: {names}"
  },
  search: {
    label: "Search the archive",
    placeholder: "Search crafts, places or materials",
    submit: "Search"
  },
  toolbar: {
    label: "Filter the archive",
    family: "Family",
    familyAll: "All",
    state: "State",
    stateAll: "All states",
    alsoFiltering: "Also filtering by",
    period: "{from} to {to}"
  },
  showingAll: {
    one: "Showing the one craft",
    other: "Showing all {count} crafts"
  },
  showingRange: "Showing {first}–{last} of {count} crafts",
  archiveEmpty: {
    title: "Crafts appear here as they are recorded",
    text: "Each one joins the map at its place, and the list by family and state."
  },
  view: {
    label: "View",
    list: "List",
    map: "Map"
  },
  family: {
    textile: { short: "Textile", title: "Textile-based crafts" },
    metal: { short: "Metal", title: "Metal crafts" },
    stone: { short: "Stone", title: "Stone crafts" },
    wood: { short: "Wood", title: "Wood crafts" },
    leather: { short: "Leather", title: "Leather crafts" },
    "natural-fibre": { short: "Natural fibre", title: "Natural fibre and grass crafts" },
    mud: { short: "Mud", title: "Mud-based crafts" },
    paper: { short: "Paper", title: "Paper crafts" },
    miscellaneous: { short: "Miscellaneous", title: "Miscellaneous crafts" }
  },
  facetNotes: {
    scanned:
      "The material and technique lists are built from {scanned} of {total} published crafts, so a value used only by the rest is not offered as a chip.",
    materials: "{shown} of {distinct} materials are shown, the most used first.",
    techniques: "{shown} of {distinct} techniques are shown, the most used first."
  },
  summary: {
    noun: { singular: "craft", plural: "crafts" },
    remedy: "Narrow it by region, material or period to reach the rest."
  },
  noMatch: {
    title: "No crafts match these filters",
    description:
      "Nothing in the published archive answers all of them at once. Clearing one at a time usually shows which is doing the narrowing.",
    action: "Clear every filter"
  },
  noCrafts: {
    title: "No crafts to show",
    description: "There are no craft records to show right now."
  },
  listEnd: {
    truncated:
      "That is the end of the first {shown} crafts. {total} match in all — narrow the filters or the period to reach the others.",
    complete: "That is every craft in this selection."
  },
  filters: {
    section: "Narrow the archive",
    bar: "Craft filters",
    searchLabel: "Search the craft archive",
    searchPlaceholder: "A craft, a material, a place…",
    region: "Region",
    regionAll: "Every region",
    school: "School",
    schoolAll: "Every school",
    material: "Material",
    materialAll: "Any material",
    technique: "Technique",
    techniqueAll: "Any technique",
    missingNames: {
      region: "region",
      school: "school",
      material: "material",
      technique: "technique"
    },
    missing: {
      one: "No {list} has been recorded against any published craft yet, so that filter is not offered.",
      other: "No {list} has been recorded against any published craft yet, so those filters are not offered."
    }
  },
  filterBar: {
    label: "Filters",
    selectAll: "All {label}",
    chipsAll: "All",
    active: "Filtering by",
    remove: "— remove this filter",
    clearAll: "Clear all",
    loading: "Loading filters…"
  },
  timeline: {
    heading: "Period",
    noDates: "No published craft has a recorded origin year yet, so there is nothing to place on a timeline.",
    window: "Showing crafts dated between {from} and {to}.",
    span: {
      one: "{n} dated craft, from {from} to {to}.",
      other: "{n} dated crafts, from {from} to {to}."
    },
    reset: "Whole period",
    earliest: "Earliest year",
    latest: "Latest year",
    bce: "{year} BCE",
    ce: "{year} CE",
    outside: {
      one: "{n} dated craft falls outside this window and is not listed.",
      other: "{n} dated crafts fall outside this window and are not listed."
    },
    undatedHidden: {
      one: "{n} craft matching the other filters has no recorded origin year, so it is not shown while the timeline is narrowed — a craft with no date cannot honestly be placed inside a window.",
      other: "{n} crafts matching the other filters have no recorded origin year, so they are not shown while the timeline is narrowed — a craft with no date cannot honestly be placed inside a window."
    },
    undatedListed: {
      one: "{n} craft in this selection has no recorded origin year. It is in the list, and not on this timeline.",
      other: "{n} crafts in this selection have no recorded origin year. They are in the list, and not on this timeline."
    },
    loading: "Loading the period control…"
  },
  panes: {
    mapHeading: "Where these crafts are practised",
    mapLabel: "Map of where these crafts are practised",
    mapFailed: "The map could not be loaded. Every craft is listed beside it, with its region.",
    attribution: "Map data",
    noLocations:
      "None of the crafts in this selection has a recorded location, so there is nothing to place on a map. They are all listed beside it.",
    unlocated: {
      one: "{n} of these crafts has no recorded location and is not on the map. All {total} are in the list.",
      other: "{n} of these crafts have no recorded location and are not on the map. All {total} are in the list."
    },
    listHeading: "The crafts in this selection",
    highlighted: "{ordinal} · {name} is highlighted in the list.",
    materials: "Materials",
    picked: "Picked on the map",
    noLocation: "No recorded location",
    bce: "{year} BCE",
    marker: "Craft {ordinal}, {name}{region} — show it in the list{current}",
    markerRegion: ", {region}",
    markerCurrent: ", currently shown",
    clusterArea: "{n} crafts in this area: {names}{more} — zoom in to separate them",
    clusterPlace: "{n} crafts recorded at the same place: {names}{more} — show the first in the list",
    clusterMore: ", and {n} more",
    clusterCount: "{n} crafts"
  },
  // The link to a craft's science on KalaVigyan. KalaVigyan is a name and stays as written.
  science: {
    link: "The science of this craft",
    where: "on KalaVigyan"
  }
};
